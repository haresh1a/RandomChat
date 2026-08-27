import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { useSocket } from "./SocketContext.jsx";
import { useAuth } from "./AuthContext.jsx";
import { useFaceBlur } from "../hooks/useFaceBlur.js";

const WebRTCContext = createContext(null);

const RTC_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" }
  ]
};

export const WebRTCProvider = ({ children }) => {
  const { socket } = useSocket();
  const { gender, chatMode } = useAuth();

  const [chatState, setChatState] = useState("IDLE");
  const [messages, setMessages] = useState([]);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const [strangerInfo, setStrangerInfo] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [mediaError, setMediaError] = useState(null);

  const localVideoRef  = useRef(null);
  const localCanvasRef = useRef(null);
  const remoteVideoRef = useRef(null); // <video> for video mode
  const remoteAudioRef = useRef(null); // <audio> for voice mode — FIX: was missing

  const localStreamRef    = useRef(null);
  const peerConnectionRef = useRef(null);
  const typingTimeoutRef  = useRef(null);
  // FIX: keep current chatMode in a ref so async callbacks always see the live value
  const chatModeRef = useRef(chatMode);
  useEffect(() => { chatModeRef.current = chatMode; }, [chatMode]);

  const { isBlurActive, toggleBlur, getCanvasStream } = useFaceBlur(localVideoRef, localCanvasRef);

  // ─── Stop local media ────────────────────────────────────────────────────────
  const stopLocalTracks = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        try { track.stop(); } catch (e) {}
      });
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
  }, []);

  // ─── Request mic/cam ─────────────────────────────────────────────────────────
  const requestMedia = useCallback(async (currentMode) => {
    const modeToUse = currentMode || chatModeRef.current;
    if (modeToUse === "text") return null;

    stopLocalTracks();
    setMediaError(null);

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: modeToUse === "video"
            ? { width: { ideal: 1280, max: 1920 }, height: { ideal: 720, max: 1080 }, frameRate: { ideal: 30 } }
            : false,
          audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 44100 }
        });
      } catch {
        // Fallback to default constraints
        stream = await navigator.mediaDevices.getUserMedia({
          video: modeToUse === "video",
          audio: true
        });
      }

      localStreamRef.current = stream;
      if (localVideoRef.current && modeToUse === "video") {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play().catch(() => {});
      }
      return stream;
    } catch (err) {
      console.warn("[WebRTC] Media access error:", err.message);
      setMediaError(
        modeToUse === "video"
          ? "Camera & microphone access required. Please allow and try again."
          : "Microphone access required. Please allow and try again."
      );
      return null;
    }
  }, [stopLocalTracks]);

  // ─── Close peer connection ────────────────────────────────────────────────────
  const closePeerConnection = useCallback(() => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    setRemoteStream(null);
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    // FIX: also clear the audio element used by voice mode
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
  }, []);

  // ─── Attach remote stream to the correct output element ──────────────────────
  // Video mode → <video ref={remoteVideoRef} />
  // Voice mode → <audio ref={remoteAudioRef} autoPlay /> (rendered inside VoiceViewport)
  const attachRemoteStream = useCallback((stream, mode) => {
    setRemoteStream(stream);
    const modeToUse = mode || chatModeRef.current;
    if (modeToUse === "video" && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = stream;
      remoteVideoRef.current.play().catch(() => {});
    } else if (remoteAudioRef.current) {
      // Voice mode: pipe audio into a dedicated <audio> element
      remoteAudioRef.current.srcObject = stream;
      remoteAudioRef.current.play().catch(() => {});
    }
  }, []);

  // ─── Setup WebRTC peer connection ─────────────────────────────────────────────
  const setupWebRTC = useCallback(async (isInitiator, currentMode) => {
    closePeerConnection();

    // FIX: always resolve mode from the ref so stale closures can't pick "text"
    const modeToUse = currentMode || chatModeRef.current;
    if (modeToUse !== "text") {
      await requestMedia(modeToUse);
    }

    const pc = new RTCPeerConnection(RTC_CONFIG);
    peerConnectionRef.current = pc;

    // Add local tracks
    let outgoingStream = localStreamRef.current;
    if (modeToUse === "video" && getCanvasStream) {
      const canvasStream = getCanvasStream();
      if (canvasStream && canvasStream.getVideoTracks().length > 0) {
        const audioTrack = outgoingStream ? outgoingStream.getAudioTracks()[0] : null;
        const videoTrack = canvasStream.getVideoTracks()[0];
        outgoingStream = new MediaStream();
        if (videoTrack) outgoingStream.addTrack(videoTrack);
        if (audioTrack)  outgoingStream.addTrack(audioTrack);
      }
    }
    if (outgoingStream) {
      outgoingStream.getTracks().forEach((track) => pc.addTrack(track, outgoingStream));
    }

    // FIX: capture modeToUse in the ontrack closure so it always has the right value
    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        attachRemoteStream(event.streams[0], modeToUse);
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit("webrtc-ice-candidate", { candidate: event.candidate });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed") {
        console.warn("[WebRTC] Connection failed — attempting ICE restart");
        try { pc.restartIce(); } catch (e) {}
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
  }, [closePeerConnection, getCanvasStream, requestMedia, socket, attachRemoteStream]);

  // Stable refs for socket callbacks (prevent listener churn)
  const setupWebRTCRef        = useRef(setupWebRTC);
  const closePeerConnectionRef = useRef(closePeerConnection);
  useEffect(() => { setupWebRTCRef.current = setupWebRTC; }, [setupWebRTC]);
  useEffect(() => { closePeerConnectionRef.current = closePeerConnection; }, [closePeerConnection]);

  // ─── Socket event listeners ───────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleWaiting = () => {
      setChatState("WAITING");
      setMessages([{ sender: "system", text: "🔍 Looking for a stranger..." }]);
    };

    const handleMatched = async (data) => {
      setChatState("CONNECTED");
      setStrangerInfo(data);
      const genderTag = data.partnerGender === "Male" ? " (Male ♂)" : data.partnerGender === "Female" ? " (Female ♀)" : "";
      setMessages([{ sender: "system", text: `🎉 Connected with ${data.partnerName || "Stranger"}${genderTag}!` }]);

      if (data.mode === "voice" || data.mode === "video") {
        await setupWebRTCRef.current(data.isInitiator, data.mode);
      }
    };

    const handlePartnerLeft = () => {
      closePeerConnectionRef.current();
      setChatState("DISCONNECTED");
      setMessages((prev) => [...prev, { sender: "system", text: "❌ Stranger has disconnected." }]);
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

    const handlePartnerStopTyping = () => setIsPartnerTyping(false);

    const handleOffer = async ({ offer }) => {
      // FIX: pass chatModeRef.current so the non-initiator always uses the live mode
      if (!peerConnectionRef.current) {
        await setupWebRTCRef.current(false, chatModeRef.current);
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

    socket.on("waiting",               handleWaiting);
    socket.on("matched",               handleMatched);
    socket.on("partner-left",          handlePartnerLeft);
    socket.on("chat-message",          handleChatMessage);
    socket.on("partner-typing",        handlePartnerTyping);
    socket.on("partner-stop-typing",   handlePartnerStopTyping);
    socket.on("webrtc-offer",          handleOffer);
    socket.on("webrtc-answer",         handleAnswer);
    socket.on("webrtc-ice-candidate",  handleIceCandidate);

    return () => {
      socket.off("waiting",              handleWaiting);
      socket.off("matched",              handleMatched);
      socket.off("partner-left",         handlePartnerLeft);
      socket.off("chat-message",         handleChatMessage);
      socket.off("partner-typing",       handlePartnerTyping);
      socket.off("partner-stop-typing",  handlePartnerStopTyping);
      socket.off("webrtc-offer",         handleOffer);
      socket.off("webrtc-answer",        handleAnswer);
      socket.off("webrtc-ice-candidate", handleIceCandidate);
    };
  }, [socket]);

  // ─── Actions ──────────────────────────────────────────────────────────────────

  const startMatching = useCallback((overrideMode) => {
    if (!socket) return;
    if (!socket.connected) socket.connect();

    closePeerConnection();
    setChatState("WAITING");
    setMessages([{ sender: "system", text: "🔍 Looking for a random partner..." }]);

    const targetMode    = overrideMode || chatModeRef.current || localStorage.getItem("chat_mode") || "text";
    const targetGender  = gender || localStorage.getItem("user_gender") || "Unspecified";
    const prefGender    = localStorage.getItem("preferred_gender") || "Any";
    const prefCountry   = localStorage.getItem("preferred_country") || "Any";

    const payload = { username: "Stranger", gender: targetGender, mode: targetMode, preferredGender: prefGender, preferredCountry: prefCountry };

    if (socket.connected) socket.emit("find-partner", payload);
    else socket.once("connect", () => socket.emit("find-partner", payload));
  }, [socket, gender, closePeerConnection]);

  const stopMatching = useCallback(() => {
    if (socket && socket.connected) {
      socket.emit("cancel-search");
      socket.emit("next-partner-cancel");
    }
    closePeerConnection();
    stopLocalTracks();
    setChatState("DISCONNECTED");
    setMessages((prev) => [...prev, { sender: "system", text: "⏹ Chat stopped. Click 'New Partner' to search again." }]);
  }, [socket, closePeerConnection, stopLocalTracks]);

  const nextPartner = useCallback(() => {
    if (!socket) return;
    if (!socket.connected) socket.connect();

    closePeerConnection();
    stopLocalTracks();
    setChatState("WAITING");
    setMessages([{ sender: "system", text: "🔍 Looking for a new partner..." }]);

    const targetMode   = chatModeRef.current || localStorage.getItem("chat_mode") || "text";
    const targetGender = gender || localStorage.getItem("user_gender") || "Unspecified";
    const prefGender   = localStorage.getItem("preferred_gender") || "Any";
    const prefCountry  = localStorage.getItem("preferred_country") || "Any";

    const payload = { username: "Stranger", gender: targetGender, mode: targetMode, preferredGender: prefGender, preferredCountry: prefCountry };

    if (socket.connected) socket.emit("next-partner", payload);
    else socket.once("connect", () => socket.emit("next-partner", payload));
  }, [socket, gender, closePeerConnection, stopLocalTracks]);

  const sendMessage = useCallback((text) => {
    if (!socket || chatState !== "CONNECTED" || !text.trim()) return;
    socket.emit("chat-message", text.trim());
  }, [socket, chatState]);

  const sendTyping = useCallback(() => {
    if (socket && chatState === "CONNECTED") socket.emit("typing");
  }, [socket, chatState]);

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
        remoteAudioRef,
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
