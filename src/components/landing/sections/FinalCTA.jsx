import React from "react";
import { Zap, Sparkles } from "lucide-react";

export const FinalCTA = ({ onStartChat }) => (
  <section className="final-cta-section" id="start" aria-labelledby="cta-heading">
    <div className="section-inner" style={{ textAlign: "center" }}>
      <span className="section-label" style={{ justifyContent: "center", display: "inline-flex" }}>
        <Zap size={14} aria-hidden="true" />
        Instant Connection
      </span>
      <h2 id="cta-heading">Someone interesting is waiting.</h2>
      <p>
        Jump in right now — no sign-up, no app install, 100% free and anonymous.
      </p>
      <button
        className="btn btn-primary btn-primary-glow btn-lg"
        onClick={onStartChat}
        aria-label="Start a random chat now"
        style={{ minWidth: "240px", fontSize: "16px", padding: "16px 40px" }}
      >
        <Zap size={19} aria-hidden="true" />
        Start Random Chat Now
      </button>
      <p style={{ fontSize: "12px", color: "var(--text-dim)", marginTop: "20px" }}>
        18+ only · By continuing you agree to our{" "}
        <a href="/terms" style={{ color: "var(--text-muted)", textDecoration: "underline" }}>Terms</a>
        {" "}and{" "}
        <a href="/privacy" style={{ color: "var(--text-muted)", textDecoration: "underline" }}>Privacy Policy</a>
      </p>
    </div>
  </section>
);
