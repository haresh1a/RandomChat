import React, { useEffect } from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Mic, MicOff, Video as VideoIcon, VideoOff, Droplet, User, PhoneOff } from "lucide-react";

export const VideoViewport = () => {
  const {
    chatState,
    isMicOn,
    isCamOn,
    isBlurActive,
    mediaError,
    localVideoRef,
    localCanvasRef,
    remoteVideoRef,
    localStreamRef,
    toggleMic,
    toggleCam,
    toggleBlur,
    stopMatching,
    requestMedia
  } = useWebRTC();

  // Keep local video element in sync whenever the stream changes
  useEffect(() => {
    if (localVideoRef.current && localStreamRef?.current) {
      if (localVideoRef.current.srcObject !== localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
        localVideoRef.current.play().catch(() => {});
      }
    }
  }, [localVideoRef, localStreamRef, chatState]);

  return (
    /*
     * .video-container now uses flex:1 / min-height:0 (set in CSS) so it fills
     * the entire .media-panel height rather than being a fixed 380px block.
     */
    <div className="video-container">
      {/* Remote peer video — fills the panel */}
      <div className="remote-video-wrapper">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video ref={remoteVideoRef} autoPlay playsInline />

        {chatState !== "CONNECTED" && (
          <div className="video-placeholder">
            <User size={48} style={{ opacity: 0.35 }} />
            {mediaError ? (
              <div style={{ textAlign: "center", padding: "0 16px" }}>
                <p style={{ color: "var(--warning)", marginBottom: "10px", fontSize: "14px" }}>{mediaError}</p>
                <button className="btn btn-primary" onClick={requestMedia}>
                  Allow Mic / Cam 🎥
                </button>
              </div>
            ) : (
              <p>
                {chatState === "SEARCHING" || chatState === "WAITING"
                  ? "Looking for a stranger..."
                  : "Waiting for partner video..."}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Floating PiP — local camera canvas preview */}
      <div className="local-video-wrapper">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <canvas ref={localCanvasRef} />
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video ref={localVideoRef} autoPlay playsInline muted className="hidden" />
        <span className="blur-status-badge">
          {isBlurActive ? "AI Blur" : "Clear"}
        </span>
      </div>

      {/* Floating control toolbar */}
      <div className="video-toolbar">
        <button
          className={`btn-tool ${isMicOn ? "active" : ""}`}
          onClick={toggleMic}
          title={isMicOn ? "Mute Microphone" : "Unmute Microphone"}
        >
          {isMicOn ? <Mic size={18} /> : <MicOff size={18} />}
        </button>

        <button
          className={`btn-tool ${isCamOn ? "active" : ""}`}
          onClick={toggleCam}
          title={isCamOn ? "Turn Camera Off" : "Turn Camera On"}
        >
          {isCamOn ? <VideoIcon size={18} /> : <VideoOff size={18} />}
        </button>

        <button
          className="btn-tool"
          onClick={stopMatching}
          title="End Call"
          style={{ background: "rgba(239, 68, 68, 0.2)", border: "1px solid rgba(239, 68, 68, 0.5)", color: "#ef4444" }}
        >
          <PhoneOff size={16} />
        </button>

        <button
          className="btn-tool blur-active"
          onClick={toggleBlur}
          title="Toggle AI Face Blur"
          style={{ background: isBlurActive ? "#059669" : "rgba(255, 255, 255, 0.15)" }}
        >
          <Droplet size={16} />
          <span>{isBlurActive ? "Unblur" : "Blur"}</span>
        </button>
      </div>
    </div>
  );
};
