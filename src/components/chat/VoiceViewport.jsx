import React from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Mic, MicOff, Volume2, VolumeX, PhoneOff, Flag, SkipForward } from "lucide-react";

export const VoiceViewport = ({ onReport, onNext }) => {
  const {
    chatState,
    isMicOn,
    toggleMic,
    stopMatching,
    nextPartner,
    strangerInfo,
    remoteAudioRef,
    remoteStream,
  } = useWebRTC();

  const hasAudio   = Boolean(remoteStream);
  const isConnected = chatState === "CONNECTED";
  const isWaiting   = chatState === "WAITING" || chatState === "SEARCHING";

  const partnerLabel = strangerInfo?.partnerName
    ? strangerInfo.partnerName
    : strangerInfo?.partnerGender
    ? `Stranger (${strangerInfo.partnerGender})`
    : "Stranger";

  return (
    <div className="voice-container" role="region" aria-label="Voice call area">
      {/* Hidden audio element for remote voice */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: "none" }} aria-hidden="true" />

      {/* Animated avatar ring */}
      <div
        className={`voice-avatar-ring${hasAudio && isConnected ? " voice-active" : ""}`}
        aria-hidden="true"
      >
        <div className="voice-avatar">
          {hasAudio
            ? <Volume2 size={36} color="#fff" aria-hidden="true" />
            : <VolumeX size={36} color="#94a3b8" aria-hidden="true" />
          }
        </div>
      </div>

      <p className="voice-status-text" aria-live="polite">
        {isConnected
          ? `Live Voice Call · ${partnerLabel}`
          : isWaiting
          ? "Finding a voice partner…"
          : "Voice Call Ready"}
      </p>

      {isConnected && (
        <p className="voice-hint-text" aria-live="polite">
          {hasAudio ? "Audio connected" : "Waiting for partner audio…"}
        </p>
      )}

      {/* Controls */}
      <div className="voice-controls" role="toolbar" aria-label="Voice call controls">
        <button
          className={`btn-tool${isMicOn ? " active" : ""}`}
          onClick={toggleMic}
          title={isMicOn ? "Mute mic" : "Unmute mic"}
          aria-label={isMicOn ? "Mute microphone" : "Unmute microphone"}
          aria-pressed={isMicOn}
        >
          {isMicOn
            ? <Mic size={18} aria-hidden="true" />
            : <MicOff size={18} aria-hidden="true" />
          }
        </button>

        {isConnected && (
          <button
            className="btn-tool"
            onClick={onNext || nextPartner}
            title="Skip to next partner (Esc)"
            aria-label="Skip to next voice partner"
            style={{ background: "rgba(245,158,11,0.18)", borderColor: "rgba(245,158,11,0.35)", color: "var(--warning)" }}
          >
            <SkipForward size={17} aria-hidden="true" />
          </button>
        )}

        {isConnected && (
          <button
            className="btn-tool danger"
            onClick={onReport}
            title="Report this user"
            aria-label="Report this user for inappropriate behavior"
          >
            <Flag size={16} aria-hidden="true" />
          </button>
        )}

        <button
          className="btn-tool danger"
          onClick={stopMatching}
          title="End call"
          aria-label="End this voice call"
          style={{ background: "rgba(239,68,68,0.2)", borderColor: "rgba(239,68,68,0.4)", color: "#f87171" }}
        >
          <PhoneOff size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
