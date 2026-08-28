import React from "react";
import { MessageSquare, Mic, Video } from "lucide-react";

const modes = [
  {
    icon: <MessageSquare size={26} aria-hidden="true" />,
    color: "#6366f1",
    bg: "rgba(99,102,241,0.15)",
    title: "Text Chat",
    desc: "Fast, anonymous, global. Connect through words alone — no camera or microphone needed.",
    badge: "Most Popular",
    mode: "text",
  },
  {
    icon: <Mic size={26} aria-hidden="true" />,
    color: "#10b981",
    bg: "rgba(16,185,129,0.15)",
    title: "Voice Chat",
    desc: "Talk voice-to-voice with anyone in the world. Just your microphone — your face stays private.",
    badge: null,
    mode: "voice",
  },
  {
    icon: <Video size={26} aria-hidden="true" />,
    color: "#a855f7",
    bg: "rgba(168,85,247,0.15)",
    title: "Video Chat",
    desc: "Full 1-on-1 video. AI face blur keeps you in control of your privacy while you connect.",
    badge: "AI Privacy Blur",
    mode: "video",
  },
];

export const ChatModes = ({ onModeSelect }) => (
  <section className="section" id="chat-modes">
    <div className="section-inner">
      <div style={{ textAlign: "center" }}>
        <span className="section-label">Chat Modes</span>
        <h2 className="section-heading">
          One platform,<br />three ways to connect.
        </h2>
        <p className="section-subtext" style={{ margin: "0 auto" }}>
          Pick what feels right. Switch anytime. Every mode is 100% anonymous.
        </p>
      </div>

      <div className="chat-modes-grid">
        {modes.map(({ icon, color, bg, title, desc, badge, mode }) => (
          <div
            key={mode}
            className="chat-mode-card"
            onClick={() => onModeSelect && onModeSelect(mode)}
            role="button"
            tabIndex={0}
            aria-label={`Start ${title.toLowerCase()}`}
            onKeyDown={(e) => e.key === "Enter" && onModeSelect && onModeSelect(mode)}
          >
            <div className="chat-mode-icon-wrap" style={{ background: bg }}>
              <span style={{ color }}>{icon}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h3>{title}</h3>
              {badge && (
                <span style={{
                  fontSize: "10px", fontWeight: "700", padding: "3px 8px",
                  borderRadius: "20px", background: `${bg}`, color, border: `1px solid ${color}40`,
                  whiteSpace: "nowrap"
                }}>
                  {badge}
                </span>
              )}
            </div>
            <p>{desc}</p>
            <button
              className="btn btn-secondary btn-sm"
              style={{ width: "fit-content", marginTop: "4px" }}
              aria-label={`Start ${title.toLowerCase()}`}
            >
              Try {title} →
            </button>
          </div>
        ))}
      </div>
    </div>
  </section>
);
