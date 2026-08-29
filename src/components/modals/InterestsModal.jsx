import React, { useState, useEffect } from "react";
import { X, Sparkles, Check } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

const INTERESTS = [
  { id: "gaming",    label: "🎮 Gaming" },
  { id: "music",     label: "🎵 Music" },
  { id: "coding",    label: "💻 Programming" },
  { id: "movies",    label: "🎬 Movies & TV" },
  { id: "travel",    label: "✈️ Travel" },
  { id: "sports",    label: "⚽ Sports & Fitness" },
  { id: "study",     label: "📚 Books & Study" },
  { id: "language",  label: "🌍 Languages" },
  { id: "tech",      label: "🔬 Tech & AI" },
  { id: "art",       label: "🎨 Art & Design" },
  { id: "cooking",   label: "🍳 Food & Cooking" },
  { id: "anime",     label: "🌸 Anime & Manga" },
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
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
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
      <div className="modal-card" style={{ maxWidth: "520px" }}>
        <button
          className="btn btn-secondary btn-sm"
          style={{ position: "absolute", top: "18px", right: "18px", width: "32px", height: "32px", padding: 0 }}
          onClick={onClose}
          aria-label="Close interests dialog"
        >
          <X size={16} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
          <div style={{
            width: "36px",
            height: "36px",
            borderRadius: "10px",
            background: "rgba(99, 102, 241, 0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--primary-light)"
          }}>
            <Sparkles size={20} />
          </div>
          <h2 id="interests-modal-title" style={{ fontSize: "20px", fontWeight: "800" }}>
            Choose Your Interests
          </h2>
        </div>

        <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "6px" }}>
          Pick up to {MAX_SELECTIONS} topics. We'll prioritize pairing you with people who share common passions.
        </p>
        <p style={{ fontSize: "12px", color: "var(--primary-light)", fontWeight: "600", marginBottom: "20px" }}>
          {selected.length} of {MAX_SELECTIONS} selected
        </p>

        <div className="interests-grid" role="group" aria-label="Interest tags">
          {INTERESTS.map(({ id, label }) => {
            const isSel = selected.includes(id);
            return (
              <button
                key={id}
                type="button"
                className={`interest-tag ${isSel ? "active" : ""}`}
                onClick={() => toggle(id)}
                aria-pressed={isSel}
                disabled={!isSel && selected.length >= MAX_SELECTIONS}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: "12px", marginTop: "28px" }}>
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            Skip for Now
          </button>
          <button className="btn btn-primary btn-primary-glow" style={{ flex: 1 }} onClick={handleSave}>
            <Check size={16} aria-hidden="true" />
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
};
