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

  const [chatState, setChatState] = useState("IDLE"); // IDLE | WAITING | CONNECTED | DISCONNECTED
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

  // Stop local media tracks safely
  const stopLocalTracks = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {}
      });
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
  }, []);

  // Request camera and microphone access
  const requestMedia = useCallback(async (currentMode) => {
    const modeToUse = currentMode || chatMode;
    if (modeToUse === "text") return null;

    stopLocalTracks();
    setMediaError(null);

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: modeToUse === "video" ? { width: { ideal: 1280, max: 1920 }, height: { ideal: 720, max: 1080 }, frameRate: { ideal: 30 } } : false,
          audio: true
        });
      } catch (hdErr) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: modeToUse === "video" ? true : false,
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

  // WebRTC PeerConnection setup
  const setupWebRTC = useCallback(async (isInitiator, currentMode) => {
    closePeerConnection();

    const modeToUse = currentMode || chatMode;
    if (modeToUse !== "text") {
      await requestMedia(modeToUse);
    }

    const pc = new RTCPeerConnection(RTC_CONFIG);
    peerConnectionRef.current = pc;

    let outgoingStream = localStreamRef.current;
    if (modeToUse === "video" && getCanvasStream) {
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
  }, [chatMode, closePeerConnection, getCanvasStream, requestMedia, socket]);

  // Refs for callbacks to prevent listener churn in socket useEffect
  const setupWebRTCRef = useRef(setupWebRTC);
  useEffect(() => {
    setupWebRTCRef.current = setupWebRTC;
  }, [setupWebRTC]);

  const closePeerConnectionRef = useRef(closePeerConnection);
  useEffect(() => {
    closePeerConnectionRef.current = closePeerConnection;
  }, [closePeerConnection]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleWaiting = () => {
      setChatState("WAITING");
      setMessages([
        { sender: "system", text: "🔍 Looking for a stranger..." }
      ]);
    };

    const handleMatched = async (data) => {
      setChatState("CONNECTED");
      setStrangerInfo(data);
      const genderTag = data.partnerGender === "Male" ? " (Male ♂)" : data.partnerGender === "Female" ? " (Female ♀)" : "";
      setMessages([
        { sender: "system", text: `🎉 Connected with ${data.partnerName || "Stranger"}${genderTag}!` }
      ]);

      if (data.mode === "voice" || data.mode === "video") {
        if (setupWebRTCRef.current) {
          await setupWebRTCRef.current(data.isInitiator, data.mode);
        }
      }
    };

    const handlePartnerLeft = () => {
      if (closePeerConnectionRef.current) {
        closePeerConnectionRef.current();
      }
      setChatState("DISCONNECTED");
      setMessages((prev) => [
        ...prev,
        { sender: "system", text: "❌ Stranger has disconnected." }
      ]);
    };

    const handleChatMessage = (msgData) => {
      setIsPartnerTyping(false);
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
      if (!peerConnectionRef.current && setupWebRTCRef.current) {
        await setupWebRTCRef.current(false);
      }
      try {
        if (peerConnectionRef.current) {
          await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await peerConnectionRef.current.createAnswer();
          await peerConnectionRef.current.setLocalDescription(answer);
          socket.emit("webrtc-answer", { answer });
        }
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
  }, [socket]);

  // Start searching / matching queue
  const startMatching = useCallback((overrideMode) => {
    if (!socket) return;

    if (!socket.connected) {
      socket.connect();
    }

    closePeerConnection();
    setChatState("WAITING");
    setMessages([
      { sender: "system", text: "🔍 Looking for a random partner..." }
    ]);

    const targetMode = overrideMode || chatMode || localStorage.getItem("chat_mode") || "text";
    const targetGender = gender || localStorage.getItem("user_gender") || "Unspecified";
    const prefGender = localStorage.getItem("preferred_gender") || "Any";
    const prefCountry = localStorage.getItem("preferred_country") || "Any";

    const payload = {
      username: "Stranger",
      gender: targetGender,
      mode: targetMode,
      preferredGender: prefGender,
      preferredCountry: prefCountry
    };

    if (socket.connected) {
      socket.emit("find-partner", payload);
    } else {
      socket.once("connect", () => {
        socket.emit("find-partner", payload);
      });
    }
  }, [socket, chatMode, gender, closePeerConnection]);

  // Stop matching queue or end session
  const stopMatching = useCallback(() => {
    if (socket && socket.connected) {
      socket.emit("cancel-search");
      socket.emit("next-partner-cancel");
    }
    closePeerConnection();
    stopLocalTracks();
    setChatState("DISCONNECTED");
    setMessages((prev) => [
      ...prev,
      { sender: "system", text: "⏹ Chat stopped. Click 'New Partner' to search again." }
    ]);
  }, [socket, closePeerConnection, stopLocalTracks]);

  // Next Partner
  const nextPartner = useCallback(() => {
    if (!socket) return;

    if (!socket.connected) {
      socket.connect();
    }

    closePeerConnection();
    stopLocalTracks();
    setChatState("WAITING");
    setMessages([
      { sender: "system", text: "🔍 Looking for a new partner..." }
    ]);

    const targetMode = chatMode || localStorage.getItem("chat_mode") || "text";
    const targetGender = gender || localStorage.getItem("user_gender") || "Unspecified";
    const prefGender = localStorage.getItem("preferred_gender") || "Any";
    const prefCountry = localStorage.getItem("preferred_country") || "Any";

    const payload = {
      username: "Stranger",
      gender: targetGender,
      mode: targetMode,
      preferredGender: prefGender,
      preferredCountry: prefCountry
    };

    if (socket.connected) {
      socket.emit("next-partner", payload);
    } else {
      socket.once("connect", () => {
        socket.emit("next-partner", payload);
      });
    }
  }, [socket, chatMode, gender, closePeerConnection, stopLocalTracks]);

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
        localStreamRef,
        startMatching,
        stopMatching,
        stopLocalTracks,
        closePeerConnection,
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
