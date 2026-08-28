import React, { useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { ShieldCheck, X, CheckCircle2, XCircle } from "lucide-react";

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
        <ShieldCheck
          size={52}
          style={{ color: "var(--warning)", margin: "0 auto 16px auto" }}
          aria-hidden="true"
        />

        <h2 id="age-modal-title" style={{ fontSize: "22px", fontWeight: "800", marginBottom: "10px" }}>
          18+ Age Verification
        </h2>
        <p id="age-modal-desc" style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: "1.6", marginBottom: "24px" }}>
          RandomChat is strictly for adults aged 18 and older. By continuing, you confirm you are at
          least 18 years of age and agree to our{" "}
          <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ color: "var(--primary-light)" }}>
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: "var(--primary-light)" }}>
            Community Guidelines
          </a>.
        </p>

        <div style={{ display: "flex", gap: "12px" }}>
          <button
            className="btn btn-secondary"
            style={{ flex: 1 }}
            onClick={onDecline}
            aria-label="I am under 18 — decline and exit"
          >
            <XCircle size={16} aria-hidden="true" />
            Under 18
          </button>
          <button
            ref={confirmRef}
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={handleConfirm}
            aria-label="Confirm I am 18 or older"
          >
            <CheckCircle2 size={16} aria-hidden="true" />
            I am 18+
          </button>
        </div>
      </div>
    </div>
  );
};
