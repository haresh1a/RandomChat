import React from "react";
import { X, Crown, Check } from "lucide-react";

export const PricingModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-card" style={{ maxWidth: "520px" }}>
        <button
          className="btn btn-secondary"
          style={{ position: "absolute", top: "16px", right: "16px", padding: "6px 10px" }}
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
          <Crown className="text-warning" size={24} />
          <h2 style={{ fontSize: "22px", fontWeight: "700" }}>RandomConnect Premium</h2>
        </div>
        <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "20px" }}>
          Unlock gender filters, country matching, and HD priority video streams.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
          <div style={{ background: "rgba(255, 255, 255, 0.04)", border: "1px solid var(--bg-card-border)", borderRadius: "18px", padding: "18px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "4px" }}>Free Guest</h3>
            <p style={{ fontSize: "20px", fontWeight: "800", color: "#fff", marginBottom: "12px" }}>$0 <span style={{ fontSize: "12px", fontWeight: "400", color: "var(--text-muted)" }}>/ forever</span></p>
            <ul style={{ listStyle: "none", fontSize: "13px", color: "var(--text-muted)", display: "flex", flexDirection: "column", gap: "8px" }}>
              <li style={{ display: "flex", alignItems: "center", gap: "6px" }}><Check size={14} className="text-success" /> Instant random matching</li>
              <li style={{ display: "flex", alignItems: "center", gap: "6px" }}><Check size={14} className="text-success" /> AI face privacy blur</li>
              <li style={{ display: "flex", alignItems: "center", gap: "6px" }}><Check size={14} className="text-success" /> Text, voice & video chat</li>
            </ul>
          </div>

          <div style={{ background: "linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(168, 85, 247, 0.15))", border: "1px solid var(--primary)", borderRadius: "18px", padding: "18px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: "700", marginBottom: "4px", color: "#fff" }}>VIP Pass</h3>
            <p style={{ fontSize: "20px", fontWeight: "800", color: "#fff", marginBottom: "12px" }}>$4.99 <span style={{ fontSize: "12px", fontWeight: "400", color: "var(--text-muted)" }}>/ month</span></p>
            <ul style={{ listStyle: "none", fontSize: "13px", color: "var(--text-muted)", display: "flex", flexDirection: "column", gap: "8px" }}>
              <li style={{ display: "flex", alignItems: "center", gap: "6px" }}><Check size={14} className="text-success" /> Gender filter matching</li>
              <li style={{ display: "flex", alignItems: "center", gap: "6px" }}><Check size={14} className="text-success" /> Country region selector</li>
              <li style={{ display: "flex", alignItems: "center", gap: "6px" }}><Check size={14} className="text-success" /> Priority 60fps HD video</li>
            </ul>
          </div>
        </div>

        <button className="btn btn-primary" style={{ width: "100%", padding: "12px", marginTop: "20px" }} onClick={onClose}>
          Upgrade to VIP Premium
        </button>
      </div>
    </div>
  );
};
