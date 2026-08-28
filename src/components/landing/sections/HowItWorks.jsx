import React from "react";
import { MessageSquare, Mic, Video, Users, Shield, Zap } from "lucide-react";

const steps = [
  {
    number: "Step 01",
    icon: <Zap size={24} aria-hidden="true" />,
    title: "Pick your mode",
    desc: "Choose Text, Voice, or Video — whatever you're comfortable with right now.",
  },
  {
    number: "Step 02",
    icon: <Users size={24} aria-hidden="true" />,
    title: "Get matched instantly",
    desc: "Our system pairs you with a real person from anywhere in the world in seconds.",
  },
  {
    number: "Step 03",
    icon: <MessageSquare size={24} aria-hidden="true" />,
    title: "Have a real conversation",
    desc: "Talk, laugh, share — completely anonymous. No username, no profile picture.",
  },
  {
    number: "Step 04",
    icon: <Shield size={24} aria-hidden="true" />,
    title: "Skip or stay",
    desc: "Hit Next at any time. Our safety tools including AI face blur keep every session private.",
  },
];

export const HowItWorks = () => (
  <section className="section" id="how-it-works">
    <div className="section-inner">
      <div style={{ textAlign: "center", marginBottom: "0" }}>
        <span className="section-label">How It Works</span>
        <h2 className="section-heading">
          Talk to someone new<br />in four simple steps.
        </h2>
        <p className="section-subtext" style={{ margin: "0 auto" }}>
          No account needed. No profile to fill out. Just click and connect.
        </p>
      </div>

      <div className="steps-grid">
        {steps.map(({ number, icon, title, desc }) => (
          <div className="step-card" key={title}>
            <p className="step-number">{number}</p>
            <div className="step-icon-wrap" aria-hidden="true">{icon}</div>
            <h3 className="step-title">{title}</h3>
            <p className="step-desc">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
