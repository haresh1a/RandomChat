import React, { useEffect, useRef } from "react";
import { X, Crown, Check, Sparkles } from "lucide-react";

export const PricingModal = ({ isOpen, onClose }) => {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    setTimeout(() => closeRef.current?.focus(), 80);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const freeFeatures = [
    "Instant random matching",
    "On-device AI face privacy blur",
    "Unlimited text, voice & video chat",
    "100% anonymous, zero logs",
    "No registration required",
  ];

  const premiumFeatures = [
    "Gender filter priority matching",
    "Country / region location filter",
    "Priority queue (zero wait time)",
    "Full HD 1080p video bitrate",
    "Unlimited custom interest tags",
  ];

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pricing-modal-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card" style={{ maxWidth: "540px" }}>
        <button
          ref={closeRef}
          className="btn btn-secondary btn-sm"
          style={{ position: "absolute", top: "18px", right: "18px", width: "32px", height: "32px", padding: 0 }}
          onClick={onClose}
          aria-label="Close pricing dialog"
        >
          <X size={16} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
          <div style={{
            width: "40px",
            height: "40px",
            borderRadius: "10px",
            background: "rgba(245, 158, 11, 0.18)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--warning)"
          }}>
            <Crown size={22} aria-hidden="true" />
          </div>
          <h2 id="pricing-modal-title" style={{ fontSize: "22px", fontWeight: "800" }}>
            RandomChat Plans
          </h2>
        </div>
        <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "24px" }}>
          Core random matching is always 100% free. Premium features are coming soon.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
          {/* Free Plan */}
          <div style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid var(--bg-card-border)",
            borderRadius: "20px",
            padding: "22px"
          }}>
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "4px" }}>Free Core</h3>
            <p style={{ fontSize: "24px", fontWeight: "800", color: "#ffffff", marginBottom: "16px" }}>
              $0 <span style={{ fontSize: "12px", fontWeight: "500", color: "var(--text-muted)" }}>/ forever</span>
            </p>
            <ul style={{ listStyle: "none", fontSize: "13px", color: "var(--text-muted)", display: "flex", flexDirection: "column", gap: "10px" }}>
              {freeFeatures.map((f) => (
                <li key={f} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Check size={15} style={{ color: "var(--success)", flexShrink: 0 }} aria-hidden="true" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Premium Plan */}
          <div style={{
            background: "linear-gradient(135deg, rgba(99,102,241,0.16), rgba(139,92,246,0.12))",
            border: "1px solid rgba(99,102,241,0.4)",
            borderRadius: "20px",
            padding: "22px",
            position: "relative",
            overflow: "hidden"
          }}>
            <div style={{
              position: "absolute", top: "12px", right: "12px",
              background: "rgba(245,158,11,0.18)", border: "1px solid rgba(245,158,11,0.45)",
              borderRadius: "20px", padding: "3px 10px",
              fontSize: "11px", fontWeight: "700", color: "var(--warning)"
            }}>
              Coming Soon
            </div>
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "4px" }}>Pro Plus</h3>
            <p style={{ fontSize: "24px", fontWeight: "800", color: "#ffffff", marginBottom: "16px" }}>
              TBA <span style={{ fontSize: "12px", fontWeight: "500", color: "var(--text-muted)" }}>/ month</span>
            </p>
            <ul style={{ listStyle: "none", fontSize: "13px", color: "var(--text-muted)", display: "flex", flexDirection: "column", gap: "10px" }}>
              <li style={{ fontSize: "12px", color: "var(--primary-light)", fontWeight: "600", marginBottom: "2px" }}>
                Everything in Free, plus:
              </li>
              {premiumFeatures.map((f) => (
                <li key={f} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Sparkles size={14} style={{ color: "var(--warning)", flexShrink: 0 }} aria-hidden="true" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <button
          className="btn btn-secondary"
          style={{ width: "100%", marginTop: "24px", padding: "12px" }}
          onClick={onClose}
        >
          Got it, Continue Free
        </button>
      </div>
    </div>
  );
};
