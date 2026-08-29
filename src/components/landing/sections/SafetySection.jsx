import React from "react";
import { ShieldCheck, EyeOff, UserCheck, AlertTriangle, Lock, ServerOff } from "lucide-react";

const safetyFeatures = [
  {
    icon: <EyeOff size={22} aria-hidden="true" />,
    title: "AI Face Privacy Shield",
    desc: "Your video feed is automatically protected by on-device AI face blur. Reveal only when you feel completely comfortable.",
  },
  {
    icon: <ServerOff size={22} aria-hidden="true" />,
    title: "Zero Log Policy",
    desc: "Your chat messages, voice audio, and video streams are completely ephemeral and never saved or archived to database storage.",
  },
  {
    icon: <Lock size={22} aria-hidden="true" />,
    title: "End-to-End P2P Encryption",
    desc: "All audio and video calls travel directly peer-to-peer using high-security WebRTC encryption standards.",
  },
  {
    icon: <UserCheck size={22} aria-hidden="true" />,
    title: "18+ Verified Community",
    desc: "We enforce strict age confirmation to ensure a mature, respectful, and safe global platform for all participants.",
  },
  {
    icon: <AlertTriangle size={22} aria-hidden="true" />,
    title: "One-Tap Instant Moderation",
    desc: "Encountering spam or misconduct? Report and block any user with a single click to immediately disconnect and alert moderators.",
  },
  {
    icon: <ShieldCheck size={22} aria-hidden="true" />,
    title: "No Account Required",
    desc: "No email, no phone number, no password required to chat. Enjoy true anonymity without compromising privacy.",
  },
];

export const SafetySection = () => (
  <section className="section safety-section" id="safety" aria-labelledby="safety-heading">
    <div className="section-inner">
      <div style={{ textAlign: "center" }}>
        <span className="section-label" style={{ background: "rgba(16,185,129,0.12)", color: "var(--success)", borderColor: "rgba(16,185,129,0.3)" }}>
          <ShieldCheck size={14} aria-hidden="true" />
          Security & Privacy
        </span>
        <h2 id="safety-heading" className="section-heading">
          Your privacy and safety<br />are engineered first.
        </h2>
        <p className="section-subtext" style={{ margin: "0 auto" }}>
          We designed safety and encryption directly into the architecture of RandomChat.
        </p>
      </div>

      <div className="safety-grid">
        {safetyFeatures.map(({ icon, title, desc }) => (
          <div className="safety-card" key={title}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
              <span style={{ color: "var(--success)" }}>{icon}</span>
              <h4>{title}</h4>
            </div>
            <p>{desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
