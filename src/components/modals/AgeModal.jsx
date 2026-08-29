import React, { useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { ShieldCheck, CheckCircle2, XCircle } from "lucide-react";

export const AgeModal = ({ isOpen, onConfirm, onDecline }) => {
  const { verifyAge } = useAuth();
  const confirmRef   = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === "Escape") onDecline(); };
    window.addEventListener("keydown", onKey);
    setTimeout(() => confirmRef.current?.focus(), 80);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onDecline]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    verifyAge();
    onConfirm();
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-modal-title"
      aria-describedby="age-modal-desc"
    >
      <div className="modal-card" style={{ textAlign: "center" }}>
        <div style={{
          width: "60px",
          height: "60px",
          borderRadius: "50%",
          background: "rgba(245, 158, 11, 0.15)",
          border: "1px solid rgba(245, 158, 11, 0.35)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 18px auto",
          color: "var(--warning)",
          boxShadow: "0 0 20px rgba(245, 158, 11, 0.2)"
        }}>
          <ShieldCheck size={32} aria-hidden="true" />
        </div>

        <h2 id="age-modal-title" style={{ fontSize: "22px", fontWeight: "800", marginBottom: "10px" }}>
          18+ Age Verification
        </h2>
        <p id="age-modal-desc" style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: "1.65", marginBottom: "26px" }}>
          RandomChat is exclusively for adults aged 18 and older. By proceeding, you certify you are at
          least 18 years of age and agree to our{" "}
          <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ color: "var(--primary-light)", textDecoration: "underline" }}>
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: "var(--primary-light)", textDecoration: "underline" }}>
            Community Guidelines
          </a>.
        </p>

        <div style={{ display: "flex", gap: "12px" }}>
          <button
            className="btn btn-secondary"
            style={{ flex: 1, padding: "13px 16px" }}
            onClick={onDecline}
            aria-label="I am under 18 — decline and exit"
          >
            <XCircle size={17} aria-hidden="true" />
            Under 18
          </button>
          <button
            ref={confirmRef}
            className="btn btn-primary btn-primary-glow"
            style={{ flex: 1, padding: "13px 16px" }}
            onClick={handleConfirm}
            aria-label="Confirm I am 18 or older"
          >
            <CheckCircle2 size={17} aria-hidden="true" />
            I am 18+
          </button>
        </div>
      </div>
    </div>
  );
};
