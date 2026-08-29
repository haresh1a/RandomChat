import React, { useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Mic, MicOff, Video as VideoIcon, VideoOff, Droplet, User, PhoneOff, Flag, SkipForward, Sparkles } from "lucide-react";

export const VideoViewport = ({ onReport, onNext }) => {
  const { saveChatMode } = useAuth();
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
    startMatching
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

  const handleSwitchToText = () => {
    saveChatMode("text");
    startMatching("text");
  };

  return (
    <div className="video-container" role="region" aria-label="Video chat area">
      {/* Remote Video */}
      <div className="remote-video-wrapper">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          aria-label="Partner's video"
        />

        {/* Partner Overlay When Connected */}
        {isConnected && strangerInfo && (
          <div
            style={{
              position: "absolute",
              top: 14,
              left: 14,
              background: "rgba(8, 12, 22, 0.82)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              borderRadius: "20px",
              padding: "6px 14px",
              fontSize: "12px",
              fontWeight: "700",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: "var(--text-main)",
              border: "1px solid rgba(255,255,255,0.15)",
              boxShadow: "0 4px 16px rgba(0,0,0,0.5)"
            }}
          >
            <span className="pulse-dot" style={{ width: "7px", height: "7px" }} />
            {strangerInfo.partnerUserId && strangerInfo.partnerName ? strangerInfo.partnerName : "Stranger"}
            {strangerInfo.partnerGender === "Male" ? " ♂" : strangerInfo.partnerGender === "Female" ? " ♀" : ""}
          </div>
        )}

        {/* Placeholder When Not Connected */}
        {!isConnected && (
          <div className="video-placeholder">
            <div style={{
              width: "80px",
              height: "80px",
              borderRadius: "50%",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid var(--bg-card-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              <User size={44} style={{ opacity: 0.3 }} aria-hidden="true" />
            </div>

            {mediaError ? (
              <div className="media-error-card" role="alert">
                <h3>
                  {mediaError.toLowerCase().includes("camera")
                    ? "Camera Access Required"
                    : "Microphone Access Required"}
                </h3>
                <p>
                  {mediaError.toLowerCase().includes("camera")
                    ? "Your browser blocked camera access. Please click the camera icon in your address bar to allow permissions and retry."
                    : "Your browser blocked microphone access. Please allow permissions in your browser settings."}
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
                    onClick={handleSwitchToText}
                    aria-label="Switch to text chat mode"
                  >
                    Use Text Mode
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                <p style={{ fontSize: "15px", fontWeight: "600", color: "var(--text-main)" }} aria-live="polite">
                  {isWaiting ? "Looking for a video partner…" : "Waiting for partner video feed…"}
                </p>
                <p style={{ fontSize: "12px", color: "var(--text-dim)" }}>
                  AI face blur is enabled for your privacy
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Picture-in-Picture Self Camera Preview */}
      <div className="local-video-wrapper" aria-label="Your camera preview" role="img">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <canvas ref={localCanvasRef} aria-hidden="true" />
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video ref={localVideoRef} autoPlay playsInline muted className="hidden" aria-hidden="true" />
        <span
          className="blur-status-badge"
          title={isBlurActive ? "AI face blur is active on your camera" : "Face blur is disabled"}
          aria-live="polite"
        >
          {isBlurActive ? "AI Blur" : "Clear"}
        </span>
      </div>

      {/* Floating Cinematic Video Toolbar */}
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
        >
          <Droplet size={15} aria-hidden="true" />
          <span aria-hidden="true">{isBlurActive ? "Unblur" : "Blur Face"}</span>
        </button>

        {isConnected && (
          <button
            className="btn-tool"
            onClick={onNext || nextPartner}
            title="Skip to next partner (Esc)"
            aria-label="Skip to next partner"
            style={{ background: "rgba(245,158,11,0.2)", borderColor: "rgba(245,158,11,0.45)", color: "var(--warning)" }}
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
        >
          <PhoneOff size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
