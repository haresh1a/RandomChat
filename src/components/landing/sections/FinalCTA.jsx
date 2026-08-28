import React from "react";
import { Zap } from "lucide-react";

export const FinalCTA = ({ onStartChat }) => (
  <section className="final-cta-section" id="start">
    <div className="section-inner" style={{ textAlign: "center" }}>
      <span className="section-label" style={{ justifyContent: "center", display: "inline-flex" }}>
        <Zap size={13} aria-hidden="true" />
        Ready?
      </span>
      <h2>Someone new is waiting.</h2>
      <p>
        Join right now — no account, no registration, no strings attached.
      </p>
      <button
        className="btn btn-primary btn-lg"
        onClick={onStartChat}
        aria-label="Start a random chat now"
        style={{ minWidth: "200px" }}
      >
        Start Random Chat
      </button>
      <p style={{ fontSize: "12px", color: "var(--text-dim)", marginTop: "16px" }}>
        18+ only · By continuing you agree to our{" "}
        <a href="/terms" style={{ color: "var(--text-muted)", textDecoration: "underline" }}>Terms</a>
        {" "}and{" "}
        <a href="/privacy" style={{ color: "var(--text-muted)", textDecoration: "underline" }}>Privacy Policy</a>
      </p>
    </div>
  </section>
);
