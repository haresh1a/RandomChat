import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { MessageSquare, Phone, Video, Shield, Users, Globe, Play, Send } from "lucide-react";

export const Hero = ({ onStartMatching }) => {
  const { chatMode, saveMode, gender } = useAuth();
  const [preferredGender, setPreferredGender] = useState(
    () => localStorage.getItem("preferred_gender") || "Any"
  );
  const [preferredCountry, setPreferredCountry] = useState(
    () => localStorage.getItem("preferred_country") || "Any"
  );

  const handleModeChange = (mode) => {
    saveMode(mode);
  };

  const handleGenderChange = (e) => {
    const val = e.target.value;
    setPreferredGender(val);
    localStorage.setItem("preferred_gender", val);
  };

  const handleCountryChange = (e) => {
    const val = e.target.value;
    setPreferredCountry(val);
    localStorage.setItem("preferred_country", val);
  };

  return (
    <main style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px 8px", textAlign: "center" }}>
      <div style={{ maxWidth: "820px", width: "100%" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "6px 16px", background: "rgba(99, 102, 241, 0.15)", border: "1px solid rgba(99, 102, 241, 0.35)", borderRadius: "30px", color: "#a5b4fc", fontSize: "13px", fontWeight: "600", marginBottom: "16px" }}>
          <Globe size={14} /> Instant 1-on-1 Text, Voice & Video
        </span>

        <h1 style={{ fontSize: "36px", fontWeight: "800", lineHeight: "1.2", marginBottom: "12px", background: "linear-gradient(135deg, #ffffff 40%, #c7d2fe)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          Random Video, Voice & Text Chat with People Anywhere
        </h1>

        <p style={{ fontSize: "15px", color: "var(--text-muted)", lineHeight: "1.6", marginBottom: "28px", maxWidth: "680px", margin: "0 auto 28px auto" }}>
          No registration required for guests. Select chat mode, toggle AI privacy face blur, and connect instantly with strangers globally.
        </p>

        {/* Mode Selector Cards — uses .mode-grid CSS class with 360px breakpoint */}
        <div className="mode-grid">
          <button
            className={`btn ${chatMode === "text" ? "btn-primary" : "btn-secondary"}`}
            style={{ flexDirection: "column", padding: "16px 10px", borderRadius: "18px", gap: "6px" }}
            onClick={() => handleModeChange("text")}
          >
            <MessageSquare size={22} />
            <span style={{ fontSize: "13px" }}>Text Chat</span>
          </button>

          <button
            className={`btn ${chatMode === "voice" ? "btn-primary" : "btn-secondary"}`}
            style={{ flexDirection: "column", padding: "16px 10px", borderRadius: "18px", gap: "6px" }}
            onClick={() => handleModeChange("voice")}
          >
            <Phone size={22} />
            <span style={{ fontSize: "13px" }}>Voice Call</span>
          </button>

          <button
            className={`btn ${chatMode === "video" ? "btn-primary" : "btn-secondary"}`}
            style={{ flexDirection: "column", padding: "16px 10px", borderRadius: "18px", gap: "6px" }}
            onClick={() => handleModeChange("video")}
          >
            <Video size={22} />
            <span style={{ fontSize: "13px" }}>Video Call</span>
          </button>
        </div>

        {/* Filter Controls Bar — constrained pills that wrap gracefully */}
        <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginBottom: "24px", flexWrap: "wrap", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(15, 23, 42, 0.6)", padding: "8px 14px", borderRadius: "14px", border: "1px solid var(--bg-card-border)", flex: "1", minWidth: "140px", maxWidth: "220px" }}>
            <span style={{ fontSize: "13px", color: "var(--text-muted)", whiteSpace: "nowrap" }}>I prefer:</span>
            <select
              value={preferredGender}
              onChange={handleGenderChange}
              style={{ background: "transparent", border: "none", color: "#fff", fontSize: "13px", fontWeight: "600", outline: "none", cursor: "pointer", flex: 1, minWidth: 0 }}
            >
              <option value="Any" style={{ background: "#0f172a" }}>Any Gender</option>
              <option value="Male" style={{ background: "#0f172a" }}>Male</option>
              <option value="Female" style={{ background: "#0f172a" }}>Female</option>
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(15, 23, 42, 0.6)", padding: "8px 14px", borderRadius: "14px", border: "1px solid var(--bg-card-border)", flex: "1", minWidth: "140px", maxWidth: "220px" }}>
            <span style={{ fontSize: "13px", color: "var(--text-muted)", whiteSpace: "nowrap" }}>Region:</span>
            <select
              value={preferredCountry}
              onChange={handleCountryChange}
              style={{ background: "transparent", border: "none", color: "#fff", fontSize: "13px", fontWeight: "600", outline: "none", cursor: "pointer", flex: 1, minWidth: 0 }}
            >
              <option value="Any" style={{ background: "#0f172a" }}>Global / Any</option>
              <option value="US" style={{ background: "#0f172a" }}>United States 🇺🇸</option>
              <option value="UK" style={{ background: "#0f172a" }}>United Kingdom 🇬🇧</option>
              <option value="IN" style={{ background: "#0f172a" }}>India 🇮🇳</option>
              <option value="EU" style={{ background: "#0f172a" }}>Europe 🇪🇺</option>
            </select>
          </div>
        </div>

        {/* Start Button */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", marginBottom: "36px" }}>
          <button
            className="btn btn-primary"
            style={{ padding: "14px 36px", fontSize: "16px", borderRadius: "20px" }}
            onClick={onStartMatching}
          >
            <Play size={18} fill="currentColor" />
            <span>Start Random Matching</span>
          </button>

          <a
            href="http://t.me/RandomConnectXOBot"
            target="_blank"
            rel="noreferrer"
            className="btn btn-telegram"
            style={{ borderRadius: "16px", padding: "10px 20px" }}
          >
            <Send size={16} />
            <span>Open Telegram Bot</span>
          </a>
        </div>

        {/* Features Cards Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", textAlign: "left" }}>
          <div style={{ background: "var(--bg-card)", backdropFilter: "blur(16px)", border: "1px solid var(--bg-card-border)", borderRadius: "20px", padding: "20px" }}>
            <Video size={24} className="highlight" style={{ marginBottom: "12px" }} />
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "6px" }}>Voice & Video Calls</h3>
            <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.5" }}>
              High quality HD video and crisp voice calls directly in your browser.
            </p>
          </div>

          <div style={{ background: "var(--bg-card)", backdropFilter: "blur(16px)", border: "1px solid var(--bg-card-border)", borderRadius: "20px", padding: "20px" }}>
            <Shield size={24} className="highlight" style={{ marginBottom: "12px" }} />
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "6px" }}>AI Face Blur Privacy</h3>
            <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Silent AI detector automatically blurs your face until you choose to unblur.
            </p>
          </div>

          <div style={{ background: "var(--bg-card)", backdropFilter: "blur(16px)", border: "1px solid var(--bg-card-border)", borderRadius: "20px", padding: "20px" }}>
            <Users size={24} className="highlight" style={{ marginBottom: "12px" }} />
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "6px" }}>Make Friends & Chat</h3>
            <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.5" }}>
              Add strangers as friends to chat, call, or video call anytime.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
};
