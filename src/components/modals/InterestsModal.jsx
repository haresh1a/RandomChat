import React, { useState, useEffect } from "react";
import { X, Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

const INTERESTS = [
  { id: "gaming",    label: "🎮 Gaming" },
  { id: "music",     label: "🎵 Music" },
  { id: "coding",    label: "💻 Programming" },
  { id: "movies",    label: "🎬 Movies" },
  { id: "travel",    label: "✈️ Travel" },
  { id: "sports",    label: "⚽ Sports" },
  { id: "study",     label: "📚 Study" },
  { id: "language",  label: "🌍 Language Exchange" },
  { id: "tech",      label: "🔬 Technology" },
  { id: "art",       label: "🎨 Art" },
  { id: "cooking",   label: "🍳 Cooking" },
  { id: "fashion",   label: "👗 Fashion" },
];

const MAX_SELECTIONS = 5;

export const InterestsModal = ({ isOpen, onClose }) => {
  const { saveInterests } = useAuth();
  const [selected, setSelected] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user_interests") || "[]"); }
    catch { return []; }
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggle = (id) => {
    setSelected(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= MAX_SELECTIONS) return prev;
      return [...prev, id];
    });
  };

  const handleSave = () => {
    localStorage.setItem("user_interests", JSON.stringify(selected));
    if (saveInterests) saveInterests(selected);
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="interests-modal-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card" style={{ maxWidth: "500px" }}>
        <button
          className="btn btn-secondary btn-sm"
          style={{ position: "absolute", top: "16px", right: "16px" }}
          onClick={onClose}
          aria-label="Close interests dialog"
        >
          <X size={16} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
          <Sparkles size={22} style={{ color: "var(--primary)" }} />
          <h2 id="interests-modal-title" style={{ fontSize: "20px", fontWeight: "700" }}>
            Your Interests
          </h2>
        </div>
        <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "4px" }}>
          Select up to {MAX_SELECTIONS}. These help us find better matches — randomness is preserved.
        </p>
        <p style={{ fontSize: "12px", color: "var(--text-dim)", marginBottom: "20px" }}>
          {selected.length}/{MAX_SELECTIONS} selected
        </p>

        <div className="interests-grid" role="group" aria-label="Interest tags">
          {INTERESTS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={`interest-tag ${selected.includes(id) ? "active" : ""}`}
              onClick={() => toggle(id)}
              aria-pressed={selected.includes(id)}
              disabled={!selected.includes(id) && selected.length >= MAX_SELECTIONS}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "10px", marginTop: "24px" }}>
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            Skip
          </button>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSave}>
            Save Interests
          </button>
        </div>
      </div>
    </div>
  );
};
