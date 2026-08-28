import React, { useEffect } from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Mic, MicOff, Video as VideoIcon, VideoOff, Droplet, User, PhoneOff, Flag, SkipForward } from "lucide-react";

export const VideoViewport = ({ onReport, onNext }) => {
  const {
    chatState,
    isMicOn,
    isCamOn,
    isBlurActive,
    mediaError,
    strangerInfo,
    localVideoRef,
    localCanvasRef,
    remoteVideoRef,
    localStreamRef,
    toggleMic,
    toggleCam,
    toggleBlur,
    stopMatching,
    nextPartner,
    requestMedia,
  } = useWebRTC();

  // Keep local video element in sync when stream changes
  useEffect(() => {
    if (localVideoRef.current && localStreamRef?.current) {
      if (localVideoRef.current.srcObject !== localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
        localVideoRef.current.play().catch(() => {});
      }
    }
  }, [localVideoRef, localStreamRef, chatState]);

  const isConnected = chatState === "CONNECTED";
  const isWaiting   = chatState === "WAITING" || chatState === "SEARCHING";

  return (
    <div className="video-container" role="region" aria-label="Video chat area">
      {/* Remote video */}
      <div className="remote-video-wrapper">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          aria-label="Partner's video"
        />

        {/* Partner overlay when connected */}
        {isConnected && strangerInfo && (
          <div
            style={{
              position: "absolute",
              top: 12,
              left: 12,
              background: "rgba(8,10,18,0.75)",
              backdropFilter: "blur(8px)",
              borderRadius: "20px",
              padding: "5px 12px",
              fontSize: "12px",
              fontWeight: "600",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              color: "var(--text-main)",
              border: "1px solid rgba(255,255,255,0.12)"
            }}
          >
            <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "var(--success)", display: "inline-block" }} />
            {strangerInfo.partnerName || "Stranger"}
            {strangerInfo.partnerGender === "Male" ? " ♂" : strangerInfo.partnerGender === "Female" ? " ♀" : ""}
          </div>
        )}

        {/* Placeholder when not connected */}
        {!isConnected && (
          <div className="video-placeholder">
            <User size={52} style={{ opacity: 0.2 }} aria-hidden="true" />
            {mediaError ? (
              <div className="media-error-card" role="alert">
                <h3>
                  {mediaError.toLowerCase().includes("camera")
                    ? "Camera Access Blocked"
                    : "Microphone Access Blocked"}
                </h3>
                <p>
                  {mediaError.toLowerCase().includes("camera")
                    ? "Your browser has blocked camera access. Click the camera icon in your address bar and allow access, then try again."
                    : "Your browser has blocked microphone access. Click the microphone icon in your address bar and allow access."}
                </p>
                <div className="media-error-actions">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => requestMedia("video")}
                    aria-label="Allow camera access and retry"
                  >
                    Allow Camera
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => window.location.hash = ""}
                    aria-label="Switch to text chat mode"
                  >
                    Use Text Chat
                  </button>
                </div>
              </div>
            ) : (
              <p aria-live="polite">
                {isWaiting ? "Finding your partner…" : "Waiting for partner video…"}
              </p>
            )}
          </div>
        )}
      </div>

      {/* PiP local preview */}
      <div className="local-video-wrapper" aria-label="Your camera preview" role="img">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <canvas ref={localCanvasRef} aria-hidden="true" />
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video ref={localVideoRef} autoPlay playsInline muted className="hidden" aria-hidden="true" />
        <span
          className="blur-status-badge"
          title={isBlurActive ? "AI face blur is active" : "Face blur is off"}
          aria-live="polite"
        >
          {isBlurActive ? "AI Blur" : "Clear"}
        </span>
      </div>

      {/* Floating toolbar */}
      <div className="video-toolbar" role="toolbar" aria-label="Video call controls">
        <button
          className={`btn-tool ${isMicOn ? "active" : ""}`}
          onClick={toggleMic}
          title={isMicOn ? "Mute microphone" : "Unmute microphone"}
          aria-label={isMicOn ? "Mute microphone" : "Unmute microphone"}
          aria-pressed={isMicOn}
        >
          {isMicOn ? <Mic size={17} aria-hidden="true" /> : <MicOff size={17} aria-hidden="true" />}
        </button>

        <button
          className={`btn-tool ${isCamOn ? "active" : ""}`}
          onClick={toggleCam}
          title={isCamOn ? "Turn camera off" : "Turn camera on"}
          aria-label={isCamOn ? "Turn camera off" : "Turn camera on"}
          aria-pressed={isCamOn}
        >
          {isCamOn ? <VideoIcon size={17} aria-hidden="true" /> : <VideoOff size={17} aria-hidden="true" />}
        </button>

        <button
          className="btn-tool blur-active"
          onClick={toggleBlur}
          title={isBlurActive ? "Disable AI face blur" : "Enable AI face blur"}
          aria-label={isBlurActive ? "Disable AI face blur" : "Enable AI face blur"}
          aria-pressed={isBlurActive}
          style={{ background: isBlurActive ? "#059669" : "rgba(255,255,255,0.1)" }}
        >
          <Droplet size={15} aria-hidden="true" />
          <span aria-hidden="true">{isBlurActive ? "Unblur" : "Blur"}</span>
        </button>

        {isConnected && (
          <button
            className="btn-tool"
            onClick={onNext || nextPartner}
            title="Skip to next partner (Esc)"
            aria-label="Skip to next partner"
            style={{ background: "rgba(245,158,11,0.18)", borderColor: "rgba(245,158,11,0.35)", color: "var(--warning)" }}
          >
            <SkipForward size={16} aria-hidden="true" />
          </button>
        )}

        {isConnected && (
          <button
            className="btn-tool danger"
            onClick={onReport}
            title="Report this user"
            aria-label="Report this user for inappropriate behavior"
          >
            <Flag size={15} aria-hidden="true" />
          </button>
        )}

        <button
          className="btn-tool danger"
          onClick={stopMatching}
          title="End call"
          aria-label="End this call"
          style={{ background: "rgba(239,68,68,0.2)", borderColor: "rgba(239,68,68,0.4)", color: "#f87171" }}
        >
          <PhoneOff size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
