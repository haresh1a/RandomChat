import React, { useState } from "react";
import { MessageSquare, Mic, Video, Shield, Globe, UserCheck, Zap } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { HowItWorks } from "./sections/HowItWorks.jsx";
import { ChatModes }  from "./sections/ChatModes.jsx";
import { SafetySection } from "./sections/SafetySection.jsx";
import { FinalCTA }   from "./sections/FinalCTA.jsx";
import { Footer }     from "../layout/Footer.jsx";

const MODES = [
  { id: "text",  icon: <MessageSquare size={22} aria-hidden="true" />, label: "Text Chat",  desc: "Anonymous text" },
  { id: "voice", icon: <Mic           size={22} aria-hidden="true" />, label: "Voice Chat", desc: "Voice only" },
  { id: "video", icon: <Video         size={22} aria-hidden="true" />, label: "Video Chat",  desc: "AI face blur" },
];

const GENDER_FILTERS = [
  { id: "Any",    label: "Anyone" },
  { id: "Male",   label: "Males" },
  { id: "Female", label: "Females" },
];

const TRUST_ITEMS = [
  { icon: <Shield    size={16} aria-hidden="true" />, text: "AI face privacy blur" },
  { icon: <UserCheck size={16} aria-hidden="true" />, text: "18+ verified platform" },
  { icon: <Globe     size={16} aria-hidden="true" />, text: "No registration needed" },
  { icon: <Zap       size={16} aria-hidden="true" />, text: "Instant matching" },
];

export const Hero = ({ onStartChat, onOpenInterests }) => {
  const { chatMode, saveChatMode, genderFilter, saveGenderFilter, interests } = useAuth();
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
    // Small scroll-to-top of hero so start button is visible
    document.getElementById("hero-start-btn")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <main className="landing-page" aria-label="Random Chat landing page">
      {/* ── Hero ── */}
      <section className="hero-section" id="hero" aria-labelledby="hero-heading">
        <div className="section-inner" style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>

          {/* Headline */}
          <h1 id="hero-heading" className="hero-headline">
            Meet someone <span className="highlight">new.</span>
          </h1>
          <p className="hero-subline">
            Talk with people from around the world through text, voice, or video.
            Anonymous, free, and instant.
          </p>

          {/* Mode selector */}
          <div
            className="mode-grid"
            role="group"
            aria-label="Choose a chat mode"
            style={{ marginBottom: "28px" }}
          >
            {MODES.map(({ id, icon, label, desc }) => (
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
                <span style={{ fontSize: "11px", opacity: 0.7 }}>{desc}</span>
              </button>
            ))}
          </div>

          {/* Gender filter & Interests */}
          <div
            role="group"
            aria-label="Match preferences"
            style={{
              display: "flex",
              gap: "10px",
              marginBottom: "32px",
              flexWrap: "wrap",
              justifyContent: "center",
              alignItems: "center"
            }}
          >
            <span style={{ fontSize: "13px", color: "var(--text-muted)", alignSelf: "center", marginRight: "2px" }}>
              Match with:
            </span>
            {GENDER_FILTERS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`btn ${selectedGender === id ? "btn-primary" : "btn-secondary"} btn-sm`}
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
                className="btn btn-secondary btn-sm"
                onClick={onOpenInterests}
                aria-label="Customize topics and interests"
                style={{ borderColor: interests && interests.length > 0 ? "var(--primary)" : undefined }}
              >
                <span>🏷️ Interests</span>
                {interests && interests.length > 0 && (
                  <span style={{
                    background: "var(--primary)",
                    color: "#fff",
                    borderRadius: "10px",
                    padding: "1px 6px",
                    fontSize: "11px",
                    fontWeight: "700"
                  }}>
                    {interests.length}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Primary CTA */}
          <div className="hero-actions">
            <button
              id="hero-start-btn"
              className="btn btn-primary btn-lg"
              onClick={handleStartChat}
              aria-label={`Start ${selectedMode} chat now`}
              style={{ minWidth: "220px", fontSize: "16px", padding: "16px 36px" }}
            >
              <Zap size={18} aria-hidden="true" />
              Start Random Chat
            </button>
          </div>

          <p style={{ fontSize: "12px", color: "var(--text-dim)", marginTop: "-12px" }}>
            18+ only · 100% anonymous · No account required
          </p>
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

      {/* ── Chat Modes ── */}
      <ChatModes onModeSelect={handleModeSelect} />

      {/* ── Safety ── */}
      <SafetySection />

      {/* ── Final CTA ── */}
      <FinalCTA onStartChat={handleStartChat} />

      {/* ── Footer ── */}
      <Footer />
    </main>
  );
};
