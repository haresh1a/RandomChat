import React from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Mic, MicOff, Volume2, VolumeX, PhoneOff } from "lucide-react";

export const VoiceViewport = () => {
  const { chatState, isMicOn, toggleMic, stopMatching, strangerInfo, remoteAudioRef, remoteStream } = useWebRTC();

  const hasAudio = Boolean(remoteStream);

  return (
    <div className="voice-container">
      {/*
        FIX: This hidden <audio> element is wired to remoteAudioRef in WebRTCContext.
        Without it, incoming voice audio from the peer connection has nowhere to play.
        autoPlay is required — the browser will play as soon as srcObject is set.
        muted=false (default) so we actually hear the partner.
      */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: "none" }} />

      {/* Avatar ring with pulse animation when audio is live */}
      <div className={`voice-avatar-ring${hasAudio && chatState === "CONNECTED" ? " voice-active" : ""}`}>
        <div className="voice-avatar">
          {hasAudio ? <Volume2 size={36} color="#fff" /> : <VolumeX size={36} color="#9ca3af" />}
        </div>
      </div>

      <p className="voice-status-text">
        {chatState === "CONNECTED"
          ? `🎙️ Live Voice Call${strangerInfo?.partnerGender ? ` · ${strangerInfo.partnerGender}` : ""}`
          : chatState === "SEARCHING" || chatState === "WAITING"
          ? "🔍 Searching for a voice partner..."
          : "Voice Call Ready"}
      </p>

      {chatState === "CONNECTED" && (
        <p className="voice-hint-text">
          {hasAudio ? "✅ Audio connected" : "⏳ Waiting for partner audio..."}
        </p>
      )}

      <div className="voice-controls">
        <button
          className={`btn-tool${isMicOn ? " active" : ""}`}
          onClick={toggleMic}
          title={isMicOn ? "Mute Mic" : "Unmute Mic"}
        >
          {isMicOn ? <Mic size={18} /> : <MicOff size={18} />}
        </button>

        <button
          className="btn-tool"
          onClick={stopMatching}
          title="End Call / Stop"
          style={{ background: "rgba(239, 68, 68, 0.2)", border: "1px solid rgba(239, 68, 68, 0.5)", color: "#ef4444" }}
        >
          <PhoneOff size={16} />
        </button>
      </div>
    </div>
  );
};
