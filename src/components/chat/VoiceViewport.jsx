import React from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Mic, MicOff, Volume2 } from "lucide-react";

export const VoiceViewport = () => {
  const { chatState, isMicOn, toggleMic, strangerInfo } = useWebRTC();

  return (
    <div style={{ height: "240px", background: "radial-gradient(circle at center, #1e293b, #090d16)", borderBottom: "1px solid var(--bg-card-border)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", position: "relative" }}>
      <div style={{ position: "relative", width: "90px", height: "90px", borderRadius: "50%", background: "linear-gradient(135deg, var(--primary), var(--neon-purple))", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 30px var(--primary-glow)" }}>
        <Volume2 size={36} color="#fff" />
      </div>

      <p style={{ marginTop: "16px", fontSize: "15px", fontWeight: "600" }}>
        {chatState === "CONNECTED"
          ? `Live Voice Call (${strangerInfo?.gender || "Stranger"})`
          : chatState === "SEARCHING"
          ? "Searching for a voice partner..."
          : "Voice Call Ready"}
      </p>

      <div style={{ position: "absolute", bottom: "16px" }}>
        <button
          className={`btn-tool ${isMicOn ? "active" : ""}`}
          onClick={toggleMic}
          title={isMicOn ? "Mute Mic" : "Unmute Mic"}
        >
          {isMicOn ? <Mic size={18} /> : <MicOff size={18} />}
        </button>
      </div>
    </div>
  );
};
