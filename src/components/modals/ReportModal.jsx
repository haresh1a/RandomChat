import React, { useState, useEffect, useRef } from "react";
import { X, AlertTriangle, CheckCircle2 } from "lucide-react";

const REASONS = [
  { id: "harassment",    label: "Harassment / Bullying" },
  { id: "inappropriate", label: "Inappropriate Content" },
  { id: "spam",          label: "Spam / Promotion" },
  { id: "scam",          label: "Scam / Fraud" },
  { id: "hate",          label: "Hate Speech" },
  { id: "impersonation", label: "Impersonation" },
  { id: "other",         label: "Other Issue" },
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
      setTimeout(() => { onClose(); if (onSubmit) onSubmit(); }, 1800);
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
          style={{ position: "absolute", top: "18px", right: "18px", width: "32px", height: "32px", padding: 0 }}
          onClick={onClose}
          aria-label="Close report dialog"
        >
          <X size={16} />
        </button>

        {submitted ? (
          <div style={{ textAlign: "center", padding: "28px 0" }}>
            <div style={{
              width: "60px",
              height: "60px",
              borderRadius: "50%",
              background: "rgba(16, 185, 129, 0.15)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px auto",
              color: "var(--success)"
            }}>
              <CheckCircle2 size={34} />
            </div>
            <h2 style={{ fontSize: "20px", fontWeight: "800", marginBottom: "8px" }}>
              Report Submitted
            </h2>
            <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: "1.6" }}>
              Thank you. Your report has been dispatched to moderation. Skipping to next partner…
            </p>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
              <div style={{
                width: "38px",
                height: "38px",
                borderRadius: "10px",
                background: "rgba(239, 68, 68, 0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--danger)"
              }}>
                <AlertTriangle size={20} />
              </div>
              <h2 id="report-modal-title" style={{ fontSize: "20px", fontWeight: "800" }}>
                Report User
              </h2>
            </div>
            <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "22px" }}>
              Select the category that best describes the violation.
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
                Additional Details <span style={{ color: "var(--text-dim)", fontWeight: "400" }}>(optional)</span>
              </label>
              <textarea
                id="report-desc"
                className="report-description"
                placeholder="Describe what occurred (optional)…"
                value={description}
                onChange={(e) => setDesc(e.target.value)}
                maxLength={500}
              />
              <p style={{ fontSize: "11px", color: "var(--text-dim)", textAlign: "right", marginTop: "4px" }}>
                {description.length}/500
              </p>

              <div style={{ display: "flex", gap: "12px", marginTop: "22px" }}>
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
