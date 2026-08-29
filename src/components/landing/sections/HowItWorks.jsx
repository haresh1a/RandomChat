import React from "react";
import { MessageSquare, Users, Shield, Zap, Sparkles } from "lucide-react";

const steps = [
  {
    number: "01",
    icon: <Zap size={26} aria-hidden="true" />,
    title: "Select your format",
    desc: "Pick Text, Voice, or Video — whatever matches your vibe and environment right now.",
  },
  {
    number: "02",
    icon: <Users size={26} aria-hidden="true" />,
    title: "Instant matchmaking",
    desc: "Our smart queue connects you with a real person anywhere in the world in under 3 seconds.",
  },
  {
    number: "03",
    icon: <MessageSquare size={26} aria-hidden="true" />,
    title: "Enjoy genuine chat",
    desc: "Share stories, debate topics, or simply vibe. 100% private with no profile baggage.",
  },
  {
    number: "04",
    icon: <Shield size={26} aria-hidden="true" />,
    title: "Skip or stay in control",
    desc: "Press 'Esc' or click 'New Partner' anytime to move on. Our safety tools keep you secure.",
  },
];

export const HowItWorks = () => (
  <section className="section" id="how-it-works" aria-labelledby="how-it-works-heading">
    <div className="section-inner">
      <div style={{ textAlign: "center" }}>
        <span className="section-label">
          <Sparkles size={14} aria-hidden="true" />
          Simple Workflow
        </span>
        <h2 id="how-it-works-heading" className="section-heading">
          Connect with someone new<br />in four easy steps.
        </h2>
        <p className="section-subtext" style={{ margin: "0 auto" }}>
          Zero sign-ups. Zero profile setup. Just click and talk.
        </p>
      </div>

      <div className="steps-grid">
        {steps.map(({ number, icon, title, desc }) => (
          <div className="step-card" key={title}>
            <p className="step-number">Step {number}</p>
            <div className="step-icon-wrap" aria-hidden="true">{icon}</div>
            <h3 className="step-title">{title}</h3>
            <p className="step-desc">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
