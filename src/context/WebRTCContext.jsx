import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { useSocket } from "./SocketContext.jsx";
import { useAuth } from "./AuthContext.jsx";
import { useFaceBlur } from "../hooks/useFaceBlur.js";
import { soundFX } from "../utils/soundEffects.js";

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
  const { gender, chatMode, saveChatMode } = useAuth();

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
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  const localStreamRef          = useRef(null);
  const peerConnectionRef       = useRef(null);
  const typingTimeoutRef        = useRef(null);
  const pendingIceCandidatesRef = useRef([]);
  const setupPromiseRef         = useRef(null);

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

  // ─── Request mic/cam (with live stream reuse) ─────────────────────────────────
  const requestMedia = useCallback(async (currentMode) => {
    const modeToUse = currentMode || chatModeRef.current || "text";
    if (modeToUse === "text") return null;

    // Fast-path: If we already have live media tracks for this mode, reuse them
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks().filter((t) => t.readyState === "live");
      const videoTracks = localStreamRef.current.getVideoTracks().filter((t) => t.readyState === "live");
      const hasAudio = audioTracks.length > 0;
      const hasVideo = videoTracks.length > 0;

      if (modeToUse === "voice" && hasAudio) {
        return localStreamRef.current;
      }
      if (modeToUse === "video" && hasAudio && hasVideo) {
        if (localVideoRef.current && localVideoRef.current.srcObject !== localStreamRef.current) {
          localVideoRef.current.srcObject = localStreamRef.current;
          localVideoRef.current.play().catch(() => {});
        }
        return localStreamRef.current;
      }
    }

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
        // Fallback to minimal constraints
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
          ? "Camera & microphone access required for video chat. Please grant permissions and retry."
          : "Microphone access required for voice chat. Please grant permissions and retry."
      );
      return null;
    }
  }, [stopLocalTracks]);

  // ─── Close peer connection ────────────────────────────────────────────────────
  const closePeerConnection = useCallback(() => {
    if (peerConnectionRef.current) {
      try { peerConnectionRef.current.close(); } catch (e) {}
      peerConnectionRef.current = null;
    }
    setupPromiseRef.current = null;
    pendingIceCandidatesRef.current = [];
    setRemoteStream(null);
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
  }, []);

  // ─── Attach remote stream ────────────────────────────────────────────────────
  const attachRemoteStream = useCallback((stream, mode) => {
    setRemoteStream(stream);
    const modeToUse = mode || chatModeRef.current;
    if (modeToUse === "video" && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = stream;
      remoteVideoRef.current.play().catch(() => {});
    } else if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = stream;
      remoteAudioRef.current.play().catch(() => {});
    }
  }, []);

  // ─── Flush queued ICE candidates ─────────────────────────────────────────────
  const flushPendingIceCandidates = useCallback(async (pc) => {
    if (!pc || !pc.remoteDescription) return;
    while (pendingIceCandidatesRef.current.length > 0) {
      const cand = pendingIceCandidatesRef.current.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch (e) {
        console.warn("[WebRTC] Flush ICE candidate error:", e);
      }
    }
  }, []);

  // ─── Setup WebRTC peer connection (Single-flight safe) ─────────────────────────
  const setupWebRTC = useCallback(async (isInitiator, currentMode) => {
    if (setupPromiseRef.current) {
      return setupPromiseRef.current;
    }

    const runSetup = async () => {
      closePeerConnection();

      const modeToUse = currentMode || chatModeRef.current || "text";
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
          if (audioTrack) outgoingStream.addTrack(audioTrack);
        }
      }
      if (outgoingStream) {
        outgoingStream.getTracks().forEach((track) => pc.addTrack(track, outgoingStream));
      }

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

      return pc;
    };

    setupPromiseRef.current = runSetup().finally(() => {
      setupPromiseRef.current = null;
    });

    return setupPromiseRef.current;
  }, [closePeerConnection, getCanvasStream, requestMedia, socket, attachRemoteStream]);

  const setupWebRTCRef               = useRef(setupWebRTC);
  const closePeerConnectionRef       = useRef(closePeerConnection);
  const flushPendingIceCandidatesRef = useRef(flushPendingIceCandidates);

  useEffect(() => { setupWebRTCRef.current = setupWebRTC; }, [setupWebRTC]);
  useEffect(() => { closePeerConnectionRef.current = closePeerConnection; }, [closePeerConnection]);
  useEffect(() => { flushPendingIceCandidatesRef.current = flushPendingIceCandidates; }, [flushPendingIceCandidates]);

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
      const isBothAuth = Boolean(data.partnerUserId);
      const displayName = isBothAuth && data.partnerName ? data.partnerName : "Stranger";
      const genderTag = data.partnerGender === "Male" ? " (Male ♂)" : data.partnerGender === "Female" ? " (Female ♀)" : "";
      setMessages([{ sender: "system", text: `🎉 Connected with ${displayName}${genderTag}!` }]);
      soundFX.playPartnerConnected();

      if (data.mode === "voice" || data.mode === "video") {
        await setupWebRTCRef.current(data.isInitiator, data.mode);
      }
    };

    const handlePartnerLeft = () => {
      closePeerConnectionRef.current();
      setChatState("DISCONNECTED");
      setMessages((prev) => [...prev, { sender: "system", text: "❌ Stranger has disconnected." }]);
      soundFX.playPartnerDisconnected();
    };

    const handleChatMessage = (data) => {
      setMessages((prev) => [...prev, data]);
      if (data.sender !== "You") {
        soundFX.playMessageReceived();
      }
    };

    const handlePartnerTyping = () => {
      setIsPartnerTyping(true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => setIsPartnerTyping(false), 3000);
    };

    const handlePartnerStopTyping = () => {
      setIsPartnerTyping(false);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };

    const handleOffer = async ({ offer }) => {
      if (setupPromiseRef.current) {
        await setupPromiseRef.current;
      }
      if (!peerConnectionRef.current) {
        await setupWebRTCRef.current(false, chatModeRef.current);
      }
      try {
        const pc = peerConnectionRef.current;
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          await flushPendingIceCandidatesRef.current(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit("webrtc-answer", { answer });
        }
      } catch (e) {
        console.error("[WebRTC] Handle offer error:", e);
      }
    };

    const handleAnswer = async ({ answer }) => {
      if (setupPromiseRef.current) {
        await setupPromiseRef.current;
      }
      const pc = peerConnectionRef.current;
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
        await flushPendingIceCandidatesRef.current(pc);
      } catch (e) {
        console.error("[WebRTC] Handle answer error:", e);
      }
    };

    const handleIceCandidate = async ({ candidate }) => {
      const pc = peerConnectionRef.current;
      if (!pc || !pc.remoteDescription) {
        pendingIceCandidatesRef.current.push(candidate);
        return;
      }
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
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

    const targetMode    = overrideMode || chatMode || chatModeRef.current || localStorage.getItem("chat_mode") || "text";
    const targetGender  = gender || localStorage.getItem("user_gender") || "Unspecified";
    const prefGender    = localStorage.getItem("gender_filter") || localStorage.getItem("preferred_gender") || "Any";
    const prefCountry   = localStorage.getItem("preferred_country") || "Any";

    // Pre-request media for voice/video so camera starts immediately in PiP
    if (targetMode !== "text") {
      requestMedia(targetMode);
    }

    const payload = { username: "Stranger", gender: targetGender, mode: targetMode, preferredGender: prefGender, preferredCountry: prefCountry };

    if (socket.connected) socket.emit("find-partner", payload);
    else socket.once("connect", () => socket.emit("find-partner", payload));
  }, [socket, gender, chatMode, closePeerConnection, requestMedia]);

  const stopMatching = useCallback(() => {
    if (socket && socket.connected) {
      socket.emit("cancel-search");
      socket.emit("next-partner-cancel");
    }
    closePeerConnection();
    setChatState("DISCONNECTED");
    setMessages((prev) => [...prev, { sender: "system", text: "⏹ Chat stopped. Click 'New Partner' to search again." }]);
  }, [socket, closePeerConnection]);

  const nextPartner = useCallback((overrideMode) => {
    if (!socket) return;
    if (!socket.connected) socket.connect();

    closePeerConnection();
    setChatState("WAITING");
    setMessages([{ sender: "system", text: "🔍 Looking for a new partner..." }]);

    const targetMode   = overrideMode || chatMode || chatModeRef.current || localStorage.getItem("chat_mode") || "text";
    const targetGender = gender || localStorage.getItem("user_gender") || "Unspecified";
    const prefGender   = localStorage.getItem("gender_filter") || localStorage.getItem("preferred_gender") || "Any";
    const prefCountry  = localStorage.getItem("preferred_country") || "Any";

    if (targetMode !== "text") {
      requestMedia(targetMode);
    }

    const payload = { username: "Stranger", gender: targetGender, mode: targetMode, preferredGender: prefGender, preferredCountry: prefCountry };

    if (socket.connected) socket.emit("next-partner", payload);
    else socket.once("connect", () => socket.emit("next-partner", payload));
  }, [socket, gender, chatMode, closePeerConnection, requestMedia]);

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
