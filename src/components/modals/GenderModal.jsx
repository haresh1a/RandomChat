import React, { useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { X, Sparkles, UserCheck } from "lucide-react";

const GENDERS = [
  { id: "Male",         label: "Male",             emoji: "♂",  color: "#60a5fa", bg: "rgba(59, 130, 246, 0.15)", border: "rgba(59, 130, 246, 0.35)" },
  { id: "Female",       label: "Female",            emoji: "♀",  color: "#f472b6", bg: "rgba(236, 72, 153, 0.15)", border: "rgba(236, 72, 153, 0.35)" },
  { id: "Non-binary",   label: "Non-binary",        emoji: "⚧",  color: "#c084fc", bg: "rgba(168, 85, 247, 0.15)", border: "rgba(168, 85, 247, 0.35)" },
  { id: "Unspecified",  label: "Prefer not to say", emoji: "●",  color: "#94a3b8", bg: "rgba(148, 163, 184, 0.15)", border: "rgba(148, 163, 184, 0.35)" },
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
          style={{ position: "absolute", top: "18px", right: "18px", width: "32px", height: "32px", padding: 0 }}
          onClick={onClose}
          aria-label="Close gender selection"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <div style={{
          width: "52px",
          height: "52px",
          borderRadius: "50%",
          background: "linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(139, 92, 246, 0.2))",
          border: "1px solid rgba(99, 102, 241, 0.3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 16px auto",
          color: "var(--primary-light)"
        }}>
          <UserCheck size={26} aria-hidden="true" />
        </div>

        <h2 id="gender-modal-title" style={{ fontSize: "22px", fontWeight: "800", marginBottom: "8px" }}>
          Select Your Gender
        </h2>
        <p id="gender-modal-desc" style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "26px", lineHeight: "1.6" }}>
          This helps match you accurately when participants use gender filters.
          You can change or reset this preference anytime.
        </p>

        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "12px" }}
          role="group"
          aria-label="Gender options"
        >
          {GENDERS.map(({ id, label, emoji, color, bg, border }, i) => (
            <button
              key={id}
              ref={i === 0 ? firstRef : undefined}
              className="btn btn-secondary"
              style={{
                flexDirection: "column",
                padding: "20px 12px",
                minHeight: "100px",
                borderRadius: "18px",
                gap: "10px",
                background: bg,
                borderColor: border,
                transition: "all var(--transition-med)"
              }}
              onClick={() => handleSelect(id)}
              aria-label={`Select gender: ${label}`}
            >
              <span style={{ fontSize: "28px", color }} aria-hidden="true">{emoji}</span>
              <span style={{ fontSize: "13px", fontWeight: "700", color: "#ffffff" }}>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
