import React, { useState, useEffect, useRef } from "react";
import { X, AlertTriangle } from "lucide-react";

const REASONS = [
  { id: "harassment",    label: "Harassment" },
  { id: "inappropriate", label: "Inappropriate content" },
  { id: "spam",          label: "Spam / ads" },
  { id: "scam",          label: "Scam / fraud" },
  { id: "hate",          label: "Hate / abuse" },
  { id: "impersonation", label: "Impersonation" },
  { id: "other",         label: "Other" },
];

export const ReportModal = ({ isOpen, onClose, onSubmit }) => {
  const [reason, setReason]       = useState("");
  const [description, setDesc]    = useState("");
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError]         = useState("");
  const firstBtnRef               = useRef(null);

  // Focus first button on open; ESC closes
  useEffect(() => {
    if (!isOpen) return;
    setReason(""); setDesc(""); setLoading(false); setSubmitted(false); setError("");
    const t = setTimeout(() => firstBtnRef.current?.focus(), 80);
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); window.removeEventListener("keydown", onKey); };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason) { setError("Please select a reason."); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, description: description.trim() })
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to submit report.");
      }
      setSubmitted(true);
      // Auto-close after 2 seconds and trigger next partner
      setTimeout(() => { onClose(); if (onSubmit) onSubmit(); }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card" style={{ maxWidth: "480px" }}>
        <button
          className="btn btn-secondary btn-sm"
          style={{ position: "absolute", top: "16px", right: "16px" }}
          onClick={onClose}
          aria-label="Close report dialog"
        >
          <X size={16} />
        </button>

        {submitted ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div style={{ fontSize: "40px", marginBottom: "12px" }}>✅</div>
            <h2 style={{ fontSize: "20px", fontWeight: "700", marginBottom: "8px" }}>
              Report Submitted
            </h2>
            <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>
              Thank you. Your report helps keep this community safe.
              Moving to the next person…
            </p>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
              <AlertTriangle size={22} style={{ color: "var(--danger)", flexShrink: 0 }} />
              <h2 id="report-modal-title" style={{ fontSize: "20px", fontWeight: "700" }}>
                Report This User
              </h2>
            </div>
            <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "22px" }}>
              Select the reason that best describes the issue.
            </p>

            {error && <div className="alert alert-error" role="alert">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="reason-grid" role="group" aria-label="Report reason">
                {REASONS.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    ref={i === 0 ? firstBtnRef : undefined}
                    className={`reason-btn ${reason === r.id ? "active" : ""}`}
                    onClick={() => setReason(r.id)}
                    aria-pressed={reason === r.id}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <label className="form-label" htmlFor="report-desc" style={{ marginBottom: "8px", display: "block" }}>
                Additional details <span style={{ color: "var(--text-dim)" }}>(optional)</span>
              </label>
              <textarea
                id="report-desc"
                className="report-description"
                placeholder="Briefly describe what happened…"
                value={description}
                onChange={(e) => setDesc(e.target.value)}
                maxLength={500}
              />
              <p style={{ fontSize: "11px", color: "var(--text-dim)", textAlign: "right", marginTop: "4px" }}>
                {description.length}/500
              </p>

              <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                  disabled={loading || !reason}
                >
                  {loading ? "Submitting…" : "Submit Report"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
