import React, { useState } from "react";
import { MessageSquare, Mic, Video, Shield, Globe, UserCheck, Zap, Sparkles, Lock, Radio } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSocket } from "../../context/SocketContext.jsx";
import { HowItWorks } from "./sections/HowItWorks.jsx";
import { ChatModes }  from "./sections/ChatModes.jsx";
import { SafetySection } from "./sections/SafetySection.jsx";
import { FaqAccordion } from "./sections/FaqAccordion.jsx";
import { FinalCTA }   from "./sections/FinalCTA.jsx";
import { Footer }     from "../layout/Footer.jsx";

const MODES = [
  { id: "text",  icon: <MessageSquare size={24} aria-hidden="true" />, label: "Text Chat",  desc: "Instant anonymous text", tag: "Fast" },
  { id: "voice", icon: <Mic           size={24} aria-hidden="true" />, label: "Voice Chat", desc: "Voice-only audio call", tag: "Audio" },
  { id: "video", icon: <Video         size={24} aria-hidden="true" />, label: "Video Chat",  desc: "1-on-1 with AI face blur", tag: "AI Blur" },
];

const GENDER_FILTERS = [
  { id: "Any",    label: "Anyone" },
  { id: "Male",   label: "Males" },
  { id: "Female", label: "Females" },
];

const TRUST_ITEMS = [
  { icon: <Shield    size={18} aria-hidden="true" />, text: "AI Face Privacy Blur" },
  { icon: <Lock      size={18} aria-hidden="true" />, text: "End-to-End Encrypted" },
  { icon: <Globe     size={18} aria-hidden="true" />, text: "No Account Required" },
  { icon: <Zap       size={18} aria-hidden="true" />, text: "Instant Matching" },
];

export const Hero = ({ onStartChat, onOpenInterests }) => {
  const { chatMode, saveChatMode, genderFilter, saveGenderFilter, interests } = useAuth();
  const { onlineCount } = useSocket();
  const [selectedMode, setSelectedMode]     = useState(chatMode || "text");
  const [selectedGender, setSelectedGender] = useState(genderFilter || "Any");

  const handleStartChat = () => {
    saveChatMode(selectedMode);
    saveGenderFilter(selectedGender);
    if (onStartChat) onStartChat();
  };

  const handleModeSelect = (mode) => {
    setSelectedMode(mode);
    saveChatMode(mode);
    document.getElementById("hero-start-btn")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <main className="landing-page" aria-label="Random Chat landing page">
      {/* ── Hero Section ── */}
      <section className="hero-section" id="hero" aria-labelledby="hero-heading">
        <div className="section-inner" style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>

          {/* Live Activity Tag */}
          <div className="hero-live-tag" aria-label="Live platform status">
            <Radio size={14} style={{ color: "var(--neon-cyan)", animation: "pulse-anim 2s infinite" }} aria-hidden="true" />
            <span>
              {onlineCount > 0
                ? `${onlineCount.toLocaleString()} online now • 100% Anonymous`
                : "Free 1-on-1 Anonymous Chat • No Registration"}
            </span>
          </div>

          {/* Headline */}
          <h1 id="hero-heading" className="hero-headline">
            Meet someone <span className="highlight">new.</span><br />
            Right here. Right now.
          </h1>
          <p className="hero-subline">
            Connect anonymously with people across the globe through text, voice, or video.
            100% free, private, and instant.
          </p>

          {/* Mode Selector */}
          <div
            className="mode-grid"
            role="group"
            aria-label="Choose chat mode"
          >
            {MODES.map(({ id, icon, label, desc, tag }) => (
              <button
                key={id}
                type="button"
                className={`mode-card ${selectedMode === id ? "active" : ""}`}
                onClick={() => setSelectedMode(id)}
                aria-pressed={selectedMode === id}
                aria-label={`${label} mode: ${desc}`}
              >
                <span className="mode-card-icon">{icon}</span>
                <span>{label}</span>
                <span style={{ fontSize: "11px", opacity: 0.75, textAlign: "center" }}>{desc}</span>
                <span className="mode-card-tag">{tag}</span>
              </button>
            ))}
          </div>

          {/* Match Filters & Preferences */}
          <div
            className="filter-pills-wrap"
            role="group"
            aria-label="Match filter preferences"
          >
            <span className="filter-label">Match with:</span>
            {GENDER_FILTERS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`filter-pill ${selectedGender === id ? "active" : ""}`}
                onClick={() => setSelectedGender(id)}
                aria-pressed={selectedGender === id}
                aria-label={`Match with ${label}`}
              >
                {label}
              </button>
            ))}

            {onOpenInterests && (
              <button
                type="button"
                className="filter-pill"
                onClick={onOpenInterests}
                aria-label="Customize topics and interests"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  borderColor: interests && interests.length > 0 ? "var(--primary-light)" : undefined,
                  background: interests && interests.length > 0 ? "rgba(99, 102, 241, 0.18)" : undefined
                }}
              >
                <Sparkles size={13} style={{ color: "var(--warning)" }} aria-hidden="true" />
                <span>Interests</span>
                {interests && interests.length > 0 && (
                  <span style={{
                    background: "var(--primary)",
                    color: "#fff",
                    borderRadius: "10px",
                    padding: "1px 7px",
                    fontSize: "11px",
                    fontWeight: "800"
                  }}>
                    {interests.length}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Primary Call to Action */}
          <div className="hero-actions">
            <button
              id="hero-start-btn"
              className="btn btn-primary btn-primary-glow btn-lg"
              onClick={handleStartChat}
              aria-label={`Start ${selectedMode} chat now`}
              style={{ minWidth: "240px", fontSize: "16px", padding: "16px 40px" }}
            >
              <Zap size={19} aria-hidden="true" />
              Start Random Chat
            </button>
          </div>

          <p style={{ fontSize: "13px", color: "var(--text-dim)", marginTop: "-16px" }}>
            18+ verified platform · Zero logs · End-to-end encrypted
          </p>

          {/* ── Interactive Live Preview Mockup Card ── */}
          <div className="hero-mockup-card" aria-hidden="true">
            <div className="mockup-header">
              <div className="mockup-dots">
                <div className="mockup-dot" style={{ background: "#ef4444" }} />
                <div className="mockup-dot" style={{ background: "#f59e0b" }} />
                <div className="mockup-dot" style={{ background: "#10b981" }} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "var(--text-muted)", fontWeight: "600" }}>
                <span className="pulse-dot" style={{ width: "6px", height: "6px" }} />
                <span>Live Encrypted Session</span>
              </div>
              <div style={{ fontSize: "11px", color: "var(--neon-cyan)", fontWeight: "600", padding: "2px 8px", borderRadius: "10px", background: "rgba(6, 182, 212, 0.15)" }}>
                AI Blur Active
              </div>
            </div>
            <div className="mockup-body">
              <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "linear-gradient(135deg, #10b981, #06b6d4)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: "13px", fontWeight: "700", flexShrink: 0 }}>
                  S
                </div>
                <div style={{ background: "var(--stranger-msg)", border: "1px solid var(--stranger-border)", borderRadius: "16px", borderTopLeftRadius: "4px", padding: "10px 14px", fontSize: "13px", color: "var(--text-main)", maxWidth: "80%" }}>
                  Hey there! 👋 What music or podcasts have you been listening to lately?
                </div>
              </div>
              <div style={{ display: "flex", gap: "10px", alignItems: "flex-end", justifyContent: "flex-end" }}>
                <div style={{ background: "var(--you-msg)", borderRadius: "16px", borderBottomRightRadius: "4px", padding: "10px 14px", fontSize: "13px", color: "#fff", maxWidth: "80%", boxShadow: "0 4px 14px var(--you-glow)" }}>
                  Just discovered some awesome synthwave and jazz tracks! 🎶 How about you?
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── Trust Strip ── */}
      <div className="trust-strip" role="list" aria-label="Platform features">
        {TRUST_ITEMS.map(({ icon, text }) => (
          <div key={text} className="trust-item" role="listitem">
            <span className="trust-icon">{icon}</span>
            <span>{text}</span>
          </div>
        ))}
      </div>

      {/* ── How It Works ── */}
      <HowItWorks />

      {/* ── Chat Modes Bento Grid ── */}
      <ChatModes onModeSelect={handleModeSelect} />

      {/* ── Safety & Privacy ── */}
      <SafetySection />

      {/* ── Interactive FAQ Accordion ── */}
      <FaqAccordion />

      {/* ── Final Conversion CTA ── */}
      <FinalCTA onStartChat={handleStartChat} />

      {/* ── Footer ── */}
      <Footer />
    </main>
  );
};
