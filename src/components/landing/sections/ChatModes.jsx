import React from "react";
import { MessageSquare, Mic, Video, Sparkles, Shield, Zap, ArrowRight } from "lucide-react";

const modes = [
  {
    icon: <MessageSquare size={28} aria-hidden="true" />,
    color: "#6366f1",
    bg: "rgba(99,102,241,0.16)",
    title: "Text Chat",
    desc: "Ultra-fast, completely anonymous text conversations. Connect with zero equipment — no webcam or microphone required.",
    badge: "Most Popular",
    features: ["Instant Matching", "Emoji & Icebreakers", "Zero Bandwidth"],
    mode: "text",
  },
  {
    icon: <Mic size={28} aria-hidden="true" />,
    color: "#10b981",
    bg: "rgba(16,185,129,0.16)",
    title: "Voice Chat",
    desc: "Crystal-clear peer-to-peer voice conversations. Enjoy genuine spoken connection while keeping your face completely private.",
    badge: "Audio Only",
    features: ["Noise Suppression", "Live Waveform HUD", "100% Face Private"],
    mode: "voice",
  },
  {
    icon: <Video size={28} aria-hidden="true" />,
    color: "#a855f7",
    bg: "rgba(168,85,247,0.16)",
    title: "Video Chat",
    desc: "HD video calls with automated on-device AI face privacy blur. You decide exactly when you're comfortable unblurring.",
    badge: "AI Face Privacy",
    features: ["Client-Side AI Blur", "HD WebRTC Stream", "Picture-in-Picture"],
    mode: "video",
  },
];

export const ChatModes = ({ onModeSelect }) => (
  <section className="section" id="chat-modes" aria-labelledby="chat-modes-heading">
    <div className="section-inner">
      <div style={{ textAlign: "center" }}>
        <span className="section-label">
          <Sparkles size={14} aria-hidden="true" />
          Connection Modes
        </span>
        <h2 id="chat-modes-heading" className="section-heading">
          One platform.<br />Three distinct ways to connect.
        </h2>
        <p className="section-subtext" style={{ margin: "0 auto" }}>
          Choose the medium that fits your comfort level. Switch anytime with a single click.
        </p>
      </div>

      <div className="chat-modes-grid">
        {modes.map(({ icon, color, bg, title, desc, badge, features, mode }) => (
          <div
            key={mode}
            className="chat-mode-card"
            onClick={() => onModeSelect && onModeSelect(mode)}
            role="button"
            tabIndex={0}
            aria-label={`Start ${title.toLowerCase()}`}
            onKeyDown={(e) => e.key === "Enter" && onModeSelect && onModeSelect(mode)}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div className="chat-mode-icon-wrap" style={{ background: bg }}>
                <span style={{ color }}>{icon}</span>
              </div>
              {badge && (
                <span style={{
                  fontSize: "11px", fontWeight: "700", padding: "4px 10px",
                  borderRadius: "20px", background: bg, color, border: `1px solid ${color}40`,
                  whiteSpace: "nowrap"
                }}>
                  {badge}
                </span>
              )}
            </div>

            <div>
              <h3>{title}</h3>
              <p style={{ marginTop: "6px" }}>{desc}</p>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", margin: "6px 0 12px 0" }}>
              {features.map((feat) => (
                <span key={feat} style={{
                  fontSize: "11px",
                  color: "var(--text-muted)",
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid var(--bg-card-border)",
                  borderRadius: "10px",
                  padding: "2px 8px"
                }}>
                  ✓ {feat}
                </span>
              ))}
            </div>

            <button
              className="btn btn-secondary btn-sm"
              style={{ width: "100%", justifyContent: "space-between" }}
              aria-label={`Launch ${title}`}
            >
              <span>Launch {title}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  </section>
);
