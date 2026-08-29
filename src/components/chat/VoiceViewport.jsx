import React from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Mic, MicOff, Volume2, VolumeX, PhoneOff, Flag, SkipForward } from "lucide-react";

export const VoiceViewport = ({ onReport, onNext }) => {
  const { saveChatMode } = useAuth();
  const {
    chatState,
    isMicOn,
    toggleMic,
    stopMatching,
    nextPartner,
    strangerInfo,
    remoteAudioRef,
    remoteStream,
    mediaError,
    requestMedia,
    startMatching
  } = useWebRTC();

  const hasAudio   = Boolean(remoteStream);
  const isConnected = chatState === "CONNECTED";
  const isWaiting   = chatState === "WAITING" || chatState === "SEARCHING";

  const isBothAuth = Boolean(strangerInfo?.partnerUserId);
  const partnerLabel = isBothAuth && strangerInfo?.partnerName
    ? strangerInfo.partnerName
    : strangerInfo?.partnerGender && strangerInfo.partnerGender !== "Unspecified"
    ? `Stranger (${strangerInfo.partnerGender})`
    : "Stranger";

  const handleSwitchToText = () => {
    saveChatMode("text");
    startMatching("text");
  };

  return (
    <div className="voice-container" role="region" aria-label="Voice call area">
      {/* Hidden audio element for remote voice */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: "none" }} aria-hidden="true" />

      {/* Animated Avatar Ring with Sound Waves */}
      <div
        className={`voice-avatar-ring${hasAudio && isConnected ? " voice-active" : ""}`}
        aria-hidden="true"
      >
        <div className="voice-avatar">
          {hasAudio && isConnected
            ? <Volume2 size={42} color="#fff" aria-hidden="true" />
            : <VolumeX size={42} color="#94a3b8" aria-hidden="true" />
          }
        </div>
      </div>

      {/* Dynamic Audio Waveform Equalizer when live */}
      {isConnected && hasAudio && (
        <div className="waveform-equalizer" aria-hidden="true">
          <div className="waveform-bar" />
          <div className="waveform-bar" />
          <div className="waveform-bar" />
          <div className="waveform-bar" />
          <div className="waveform-bar" />
          <div className="waveform-bar" />
        </div>
      )}

      <div>
        <p className="voice-status-text" aria-live="polite">
          {isConnected
            ? `Live Voice Call · ${partnerLabel}`
            : isWaiting
            ? "Looking for a voice partner…"
            : "Voice Call Ready"}
        </p>

        <p className="voice-hint-text" aria-live="polite" style={{ marginTop: "4px" }}>
          {isConnected
            ? hasAudio ? "Encrypted P2P Audio Connected" : "Connecting audio stream…"
            : "Your camera and face remain completely private"}
        </p>
      </div>

      {mediaError && (
        <div className="media-error-card" role="alert" style={{ maxWidth: "340px", margin: "14px auto 0 auto" }}>
          <h3>Microphone Access Required</h3>
          <p>{mediaError}</p>
          <div className="media-error-actions">
            <button className="btn btn-primary btn-sm" onClick={() => requestMedia("voice")}>
              Allow Mic
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleSwitchToText}>
              Use Text Mode
            </button>
          </div>
        </div>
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
            style={{ background: "rgba(245,158,11,0.2)", borderColor: "rgba(245,158,11,0.45)", color: "var(--warning)" }}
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
        >
          <PhoneOff size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
