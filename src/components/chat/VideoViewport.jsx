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

  useEffect(() => {
    if (localVideoRef.current && localStreamRef?.current) {
      if (localVideoRef.current.srcObject !== localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
        localVideoRef.current.play().catch(() => {});
      }
    }
  }, [localVideoRef, localStreamRef, chatState]);

  return (
    <div className="video-container">
      <div className="remote-video-wrapper">
        <video id="remote-video" ref={remoteVideoRef} autoPlay playsInline />
        
        {chatState !== "CONNECTED" && (
          <div className="video-placeholder">
            <User size={48} style={{ opacity: 0.35 }} />
            {mediaError ? (
              <div style={{ textAlign: "center" }}>
                <p style={{ color: "var(--warning)", marginBottom: "10px" }}>{mediaError}</p>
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

      {/* Floating Picture-in-Picture Local Canvas Preview */}
      <div className="local-video-wrapper">
        <canvas id="local-canvas" ref={localCanvasRef} />
        <video ref={localVideoRef} autoPlay playsInline muted className="hidden" />
        <span className="blur-status-badge">
          {isBlurActive ? "AI Blur Active" : "Clear Stream"}
        </span>
      </div>

      {/* Floating Pill Privacy Control Toolbar */}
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
          title="End Call / Stop"
          style={{ background: "rgba(239, 68, 68, 0.2)", border: "1px solid rgba(239, 68, 68, 0.5)", color: "#ef4444" }}
        >
          <PhoneOff size={16} />
        </button>

        <button
          className={`btn-tool blur-active`}
          onClick={toggleBlur}
          title="Toggle AI Face Blur"
          style={{ background: isBlurActive ? "#059669" : "rgba(255, 255, 255, 0.15)" }}
        >
          <Droplet size={16} />
          <span>{isBlurActive ? "Unblur Face" : "Blur Face"}</span>
        </button>
      </div>
    </div>
  );
};
