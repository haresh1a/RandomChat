import React, { useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { X } from "lucide-react";

const GENDERS = [
  { id: "Male",         label: "Male",             emoji: "♂",  color: "#3b82f6" },
  { id: "Female",       label: "Female",            emoji: "♀",  color: "#ec4899" },
  { id: "Non-binary",   label: "Non-binary",        emoji: "⚧",  color: "#a855f7" },
  { id: "Unspecified",  label: "Prefer not to say", emoji: "●",  color: "#94a3b8" },
];

export const GenderModal = ({ isOpen, onClose, onGenderSelected }) => {
  const { saveGender } = useAuth();
  const firstRef       = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    setTimeout(() => firstRef.current?.focus(), 80);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelect = (g) => {
    saveGender(g);
    onGenderSelected(g);
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gender-modal-title"
      aria-describedby="gender-modal-desc"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card" style={{ textAlign: "center" }}>
        <button
          className="btn btn-secondary btn-sm"
          style={{ position: "absolute", top: "16px", right: "16px" }}
          onClick={onClose}
          aria-label="Close gender selection"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <h2 id="gender-modal-title" style={{ fontSize: "22px", fontWeight: "800", marginBottom: "8px" }}>
          Select Your Gender
        </h2>
        <p id="gender-modal-desc" style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "24px", lineHeight: "1.5" }}>
          This helps us match you accurately when you use gender filters.
          You can always change this later.
        </p>

        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))", gap: "10px" }}
          role="group"
          aria-label="Gender options"
        >
          {GENDERS.map(({ id, label, emoji, color }, i) => (
            <button
              key={id}
              ref={i === 0 ? firstRef : undefined}
              className="btn btn-secondary"
              style={{
                flexDirection: "column",
                padding: "18px 10px",
                minHeight: "90px",
                borderRadius: "16px",
                gap: "8px"
              }}
              onClick={() => handleSelect(id)}
              aria-label={`Select gender: ${label}`}
            >
              <span style={{ fontSize: "26px", color }} aria-hidden="true">{emoji}</span>
              <span style={{ fontSize: "13px" }}>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
