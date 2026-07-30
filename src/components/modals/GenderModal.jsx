import React from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { X, Mars, Venus, UserCheck } from "lucide-react";

export const GenderModal = ({ isOpen, onClose, onGenderSelected }) => {
  const { saveGender } = useAuth();

  if (!isOpen) return null;

  const handleSelect = (g) => {
    saveGender(g);
    onGenderSelected(g);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card" style={{ textAlign: "center" }}>
        <button
          className="btn btn-secondary"
          style={{ position: "absolute", top: "16px", right: "16px", padding: "6px 10px" }}
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <h2 style={{ fontSize: "22px", fontWeight: "700", marginBottom: "8px" }}>Select Your Gender</h2>
        <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "24px" }}>
          Helps us match you with compatible partners globally.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(90px, 1fr))", gap: "12px" }}>
          <button
            className="btn btn-secondary"
            style={{ flexDirection: "column", padding: "20px 10px", minHeight: "100px", borderRadius: "18px" }}
            onClick={() => handleSelect("Male")}
          >
            <Mars size={28} style={{ color: "#3b82f6" }} />
            <span style={{ fontSize: "13px" }}>Male</span>
          </button>

          <button
            className="btn btn-secondary"
            style={{ flexDirection: "column", padding: "20px 10px", minHeight: "100px", borderRadius: "18px" }}
            onClick={() => handleSelect("Female")}
          >
            <Venus size={28} style={{ color: "#ec4899" }} />
            <span style={{ fontSize: "13px" }}>Female</span>
          </button>

          <button
            className="btn btn-secondary"
            style={{ flexDirection: "column", padding: "20px 10px", minHeight: "100px", borderRadius: "18px" }}
            onClick={() => handleSelect("Non-binary")}
          >
            <UserCheck size={28} style={{ color: "#a855f7" }} />
            <span style={{ fontSize: "13px" }}>Non-binary</span>
          </button>
        </div>
      </div>
    </div>
  );
};
