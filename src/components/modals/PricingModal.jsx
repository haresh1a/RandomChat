import React, { useState, useEffect, useRef } from "react";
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
    "AI face privacy blur",
    "Text, voice & video chat",
    "100% anonymous",
    "No registration needed",
  ];

  const premiumFeatures = [
    "Gender filter matching",
    "Country / region selector",
    "Priority queue (fewer wait times)",
    "HD video preference",
  ];

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pricing-modal-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card" style={{ maxWidth: "520px" }}>
        <button
          ref={closeRef}
          className="btn btn-secondary btn-sm"
          style={{ position: "absolute", top: "16px", right: "16px" }}
          onClick={onClose}
          aria-label="Close pricing dialog"
        >
          <X size={16} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
          <Crown size={22} style={{ color: "var(--warning)" }} aria-hidden="true" />
          <h2 id="pricing-modal-title" style={{ fontSize: "20px", fontWeight: "700" }}>
            RandomChat Plans
          </h2>
        </div>
        <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "22px" }}>
          Everything on the free plan is always free. Premium features are coming soon.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
          {/* Free */}
          <div style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid var(--bg-card-border)",
            borderRadius: "18px",
            padding: "20px"
          }}>
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "4px" }}>Free</h3>
            <p style={{ fontSize: "22px", fontWeight: "800", color: "#fff", marginBottom: "16px" }}>
              \$0 <span style={{ fontSize: "12px", fontWeight: "400", color: "var(--text-muted)" }}>/ forever</span>
            </p>
            <ul style={{ listStyle: "none", fontSize: "13px", color: "var(--text-muted)", display: "flex", flexDirection: "column", gap: "8px" }}>
              {freeFeatures.map((f) => (
                <li key={f} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Check size={14} style={{ color: "var(--success)", flexShrink: 0 }} aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          {/* Premium — Coming Soon */}
          <div style={{
            background: "linear-gradient(135deg, rgba(99,102,241,0.12), rgba(139,92,246,0.08))",
            border: "1px solid rgba(99,102,241,0.35)",
            borderRadius: "18px",
            padding: "20px",
            position: "relative",
            overflow: "hidden"
          }}>
            <div style={{
              position: "absolute", top: "12px", right: "12px",
              background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.4)",
              borderRadius: "20px", padding: "3px 10px",
              fontSize: "11px", fontWeight: "700", color: "var(--warning)"
            }}>
              Coming Soon
            </div>
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "4px" }}>Premium</h3>
            <p style={{ fontSize: "22px", fontWeight: "800", color: "#fff", marginBottom: "16px" }}>
              TBA <span style={{ fontSize: "12px", fontWeight: "400", color: "var(--text-muted)" }}>/ month</span>
            </p>
            <ul style={{ listStyle: "none", fontSize: "13px", color: "var(--text-muted)", display: "flex", flexDirection: "column", gap: "8px" }}>
              <li style={{ fontSize: "12px", color: "var(--text-dim)", marginBottom: "4px" }}>
                Everything in Free, plus:
              </li>
              {premiumFeatures.map((f) => (
                <li key={f} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Sparkles size={13} style={{ color: "var(--primary-light)", flexShrink: 0 }} aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <button
          className="btn btn-secondary"
          style={{ width: "100%", marginTop: "20px" }}
          onClick={onClose}
        >
          Got it, continue free
        </button>
      </div>
    </div>
  );
};
