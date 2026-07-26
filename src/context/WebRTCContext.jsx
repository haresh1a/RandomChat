import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { useSocket } from "./SocketContext.jsx";
import { useAuth } from "./AuthContext.jsx";
import { useFaceBlur } from "../hooks/useFaceBlur.js";

const WebRTCContext = createContext(null);

const RTC_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ]
};

export const WebRTCProvider = ({ children }) => {
  const { socket } = useSocket();
  const { gender, chatMode } = useAuth();

  const [chatState, setChatState] = useState("IDLE"); // IDLE | SEARCHING | CONNECTED | DISCONNECTED
  const [messages, setMessages] = useState([]);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const [strangerInfo, setStrangerInfo] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [mediaError, setMediaError] = useState(null);

  const localVideoRef = useRef(null);
  const localCanvasRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const localStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const { isBlurActive, toggleBlur, getCanvasStream } = useFaceBlur(localVideoRef, localCanvasRef);

  // Stop local media tracks
  const stopLocalTracks = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
  }, []);

  // Request camera and microphone access
  const requestMedia = useCallback(async () => {
    if (chatMode === "text") return null;

    stopLocalTracks();
    setMediaError(null);

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: chatMode === "video" ? { width: { ideal: 1280, max: 1920 }, height: { ideal: 720, max: 1080 }, frameRate: { ideal: 30 } } : false,
          audio: true
        });
      } catch (hdErr) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: chatMode === "video" ? true : false,
          audio: true
        });
      }

      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play().catch(() => {});
      }
      return stream;
    } catch (err) {
      console.warn("[WebRTC] Media access error:", err.message);
      setMediaError("Microphone/Camera access required.");
      return null;
    }
  }, [chatMode, stopLocalTracks]);

  // Close peer connection
  const closePeerConnection = useCallback(() => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    setRemoteStream(null);
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  }, []);

  // WebRTC PeerConnection creation
  const createPeerConnection = useCallback(async (isInitiator) => {
    closePeerConnection();

    const pc = new RTCPeerConnection(RTC_CONFIG);
    peerConnectionRef.current = pc;

    // Attach local stream tracks
    let outgoingStream = localStreamRef.current;
    if (chatMode === "video" && getCanvasStream) {
      const canvasStream = getCanvasStream();
      if (canvasStream && canvasStream.getVideoTracks().length > 0) {
        const audioTrack = outgoingStream ? outgoingStream.getAudioTracks()[0] : null;
        const videoTrack = canvasStream.getVideoTracks()[0];
        outgoingStream = new MediaStream();
        if (videoTrack) outgoingStream.addTrack(videoTrack);
        if (audioTrack) outgoingStream.addTrack(audioTrack);
      }
    }

    if (outgoingStream) {
      outgoingStream.getTracks().forEach((track) => {
        pc.addTrack(track, outgoingStream);
      });
    }

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0];
          remoteVideoRef.current.play().catch(() => {});
        }
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit("webrtc-ice-candidate", { candidate: event.candidate });
      }
    };

    if (isInitiator) {
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit("webrtc-offer", { offer });
      } catch (e) {
        console.error("[WebRTC] Create offer error:", e);
      }
    }
  }, [chatMode, closePeerConnection, getCanvasStream, socket]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleWaiting = () => {
      setChatState("SEARCHING");
    };

    const handleMatched = async (data) => {
      setChatState("CONNECTED");
      setStrangerInfo(data);
      setMessages([
        { sender: "system", text: `🎉 Connected with ${data.partnerName || "Stranger"} (${data.partnerGender || "Unspecified"})!` }
      ]);
      await createPeerConnection(data.isInitiator);
    };

    const handlePartnerLeft = () => {
      closePeerConnection();
      setChatState("DISCONNECTED");
      setMessages((prev) => [
        ...prev,
        { sender: "system", text: "❌ Stranger disconnected." }
      ]);
    };

    const handleChatMessage = (msgData) => {
      setMessages((prev) => [
        ...prev,
        { sender: msgData.sender === "You" ? "you" : "stranger", text: msgData.text, time: msgData.time }
      ]);
    };

    const handlePartnerTyping = () => {
      setIsPartnerTyping(true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => setIsPartnerTyping(false), 2500);
    };

    const handlePartnerStopTyping = () => {
      setIsPartnerTyping(false);
    };

    const handleOffer = async ({ offer }) => {
      if (!peerConnectionRef.current) return;
      try {
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await peerConnectionRef.current.createAnswer();
        await peerConnectionRef.current.setLocalDescription(answer);
        socket.emit("webrtc-answer", { answer });
      } catch (e) {
        console.error("[WebRTC] Handle offer error:", e);
      }
    };

    const handleAnswer = async ({ answer }) => {
      if (!peerConnectionRef.current) return;
      try {
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (e) {
        console.error("[WebRTC] Handle answer error:", e);
      }
    };

    const handleIceCandidate = async ({ candidate }) => {
      if (!peerConnectionRef.current) return;
      try {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.error("[WebRTC] Handle ICE error:", e);
      }
    };

    socket.on("waiting", handleWaiting);
    socket.on("matched", handleMatched);
    socket.on("partner-left", handlePartnerLeft);
    socket.on("chat-message", handleChatMessage);
    socket.on("partner-typing", handlePartnerTyping);
    socket.on("partner-stop-typing", handlePartnerStopTyping);
    socket.on("webrtc-offer", handleOffer);
    socket.on("webrtc-answer", handleAnswer);
    socket.on("webrtc-ice-candidate", handleIceCandidate);

    return () => {
      socket.off("waiting", handleWaiting);
      socket.off("matched", handleMatched);
      socket.off("partner-left", handlePartnerLeft);
      socket.off("chat-message", handleChatMessage);
      socket.off("partner-typing", handlePartnerTyping);
      socket.off("partner-stop-typing", handlePartnerStopTyping);
      socket.off("webrtc-offer", handleOffer);
      socket.off("webrtc-answer", handleAnswer);
      socket.off("webrtc-ice-candidate", handleIceCandidate);
    };
  }, [socket, createPeerConnection, closePeerConnection]);

  // Start searching / matching queue
  const startMatching = useCallback(async () => {
    if (!socket) return;

    if (!socket.connected) {
      socket.connect();
    }

    if (chatMode !== "text") {
      try {
        await requestMedia();
      } catch (e) {
        console.warn("[WebRTC] Media request non-blocking warning:", e);
      }
    }
    closePeerConnection();
    setChatState("SEARCHING");
    setMessages([
      { sender: "system", text: "🔍 Looking for a random partner..." }
    ]);

    const emitMatch = () => {
      const activeGender = gender || localStorage.getItem("user_gender") || "Unspecified";
      const activeMode = chatMode || localStorage.getItem("chat_mode") || "text";
      const prefGender = localStorage.getItem("preferred_gender") || "Any";
      const prefCountry = localStorage.getItem("preferred_country") || "Any";

      socket.emit("find-partner", {
        gender: activeGender,
        mode: activeMode,
        preferredGender: prefGender,
        preferredCountry: prefCountry
      });
    };

    if (socket.connected) {
      emitMatch();
    } else {
      socket.once("connect", emitMatch);
    }
  }, [socket, chatMode, gender, requestMedia, closePeerConnection]);

  // Stop matching queue or end session
  const stopMatching = useCallback(() => {
    closePeerConnection();
    setChatState("IDLE");
  }, [closePeerConnection]);

  // Next Partner
  const nextPartner = useCallback(async () => {
    if (!socket) return;

    if (!socket.connected) {
      socket.connect();
    }

    if (chatMode !== "text") {
      try {
        await requestMedia();
      } catch (e) {
        console.warn("[WebRTC] Media request non-blocking warning:", e);
      }
    }
    closePeerConnection();
    setChatState("SEARCHING");
    setMessages([
      { sender: "system", text: "🔍 Looking for a new partner..." }
    ]);

    const emitNext = () => {
      const activeGender = gender || localStorage.getItem("user_gender") || "Unspecified";
      const activeMode = chatMode || localStorage.getItem("chat_mode") || "text";
      const prefGender = localStorage.getItem("preferred_gender") || "Any";
      const prefCountry = localStorage.getItem("preferred_country") || "Any";

      socket.emit("next-partner", {
        gender: activeGender,
        mode: activeMode,
        preferredGender: prefGender,
        preferredCountry: prefCountry
      });
    };

    if (socket.connected) {
      emitNext();
    } else {
      socket.once("connect", emitNext);
    }
  }, [socket, chatMode, gender, requestMedia, closePeerConnection]);

  // Send message
  const sendMessage = useCallback((text) => {
    if (!socket || chatState !== "CONNECTED" || !text.trim()) return;
    socket.emit("chat-message", text.trim());
  }, [socket, chatState]);

  // Send typing indicator
  const sendTyping = useCallback(() => {
    if (socket && chatState === "CONNECTED") {
      socket.emit("typing");
    }
  }, [socket, chatState]);

  // Toggle mic
  const toggleMic = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMicOn(audioTrack.enabled);
        if (socket) socket.emit("media-toggle", { audio: audioTrack.enabled, video: isCamOn });
      }
    }
  }, [socket, isCamOn]);

  // Toggle camera
  const toggleCam = useCallback(() => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCamOn(videoTrack.enabled);
        if (socket) socket.emit("media-toggle", { audio: isMicOn, video: videoTrack.enabled });
      }
    }
  }, [socket, isMicOn]);

  return (
    <WebRTCContext.Provider
      value={{
        chatState,
        messages,
        isMicOn,
        isCamOn,
        isBlurActive,
        isPartnerTyping,
        strangerInfo,
        remoteStream,
        mediaError,
        localVideoRef,
        localCanvasRef,
        remoteVideoRef,
        startMatching,
        stopMatching,
        nextPartner,
        sendMessage,
        sendTyping,
        toggleMic,
        toggleCam,
        toggleBlur,
        requestMedia
      }}
    >
      {children}
    </WebRTCContext.Provider>
  );
};

export const useWebRTC = () => useContext(WebRTCContext);
