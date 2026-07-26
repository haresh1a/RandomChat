import React from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { ShieldAlert, CheckCircle, XCircle } from "lucide-react";

export const AgeModal = ({ isOpen, onConfirm, onDecline }) => {
  const { verifyAge } = useAuth();

  if (!isOpen) return null;

  const handleConfirm = () => {
    verifyAge();
    onConfirm();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card" style={{ textAlign: "center" }}>
        <ShieldAlert size={48} className="text-warning" style={{ margin: "0 auto 12px auto" }} />

        <h2 style={{ fontSize: "22px", fontWeight: "700", marginBottom: "8px" }}>18+ Age Verification</h2>
        <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: "1.5", marginBottom: "24px" }}>
          RandomConnect is strictly restricted to adults aged 18 and older. By continuing, you confirm that you are at least 18 years old and agree to our Community Guidelines.
        </p>

        <div style={{ display: "flex", gap: "12px" }}>
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onDecline}>
            <XCircle size={16} />
            <span>Under 18</span>
          </button>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleConfirm}>
            <CheckCircle size={16} />
            <span>I am 18+</span>
          </button>
        </div>
      </div>
    </div>
  );
};
