import React from "react";
import { Shield, AlertTriangle, EyeOff, UserCheck } from "lucide-react";

const safetyFeatures = [
  {
    icon: <EyeOff size={20} aria-hidden="true" />,
    title: "AI Face Privacy Blur",
    desc: "Your face is automatically blurred in video mode. You control when to reveal.",
  },
  {
    icon: <UserCheck size={20} aria-hidden="true" />,
    title: "18+ Verified Platform",
    desc: "All users confirm they are 18 or older before accessing the platform.",
  },
  {
    icon: <AlertTriangle size={20} aria-hidden="true" />,
    title: "One-Click Reporting",
    desc: "See something wrong? Report in one click. Our team reviews every report.",
  },
  {
    icon: <Shield size={20} aria-hidden="true" />,
    title: "No Personal Data Stored",
    desc: "Chats are not recorded or stored. What you say stays between you and your partner.",
  },
];

export const SafetySection = () => (
  <section className="section safety-section" id="safety">
    <div className="section-inner">
      <div style={{ textAlign: "center" }}>
        <span className="section-label">Safety</span>
        <h2 className="section-heading">
          Your safety is<br />our first priority.
        </h2>
        <p className="section-subtext" style={{ margin: "0 auto" }}>
          We built privacy and safety into every layer of this platform — not as an afterthought.
        </p>
      </div>

      <div className="safety-grid">
        {safetyFeatures.map(({ icon, title, desc }) => (
          <div className="safety-card" key={title}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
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
