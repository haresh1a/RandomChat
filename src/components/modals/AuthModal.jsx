import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { X, Lock, Mail, User, ShieldCheck } from "lucide-react";

export const AuthModal = ({ isOpen, onClose }) => {
  const { login, register, verifyOtp, resendOtp } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [isOtpMode, setIsOtpMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (isOtpMode) {
      if (!otpCode || otpCode.length !== 6) {
        setError("Please enter the 6-digit OTP code.");
        return;
      }
      setLoading(true);
      try {
        await verifyOtp(email, otpCode);
        onClose();
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const isGmail = /^[a-zA-Z0-9._%+-]+@(gmail|googlemail)\.com$/i.test(email);
        if (!isGmail) {
          setError("Only official @gmail.com email addresses are allowed for registration.");
          setLoading(false);
          return;
        }
        const res = await register(username, email, password);
        if (res.requiresVerification) {
          setIsOtpMode(true);
          setSuccess(res.message || `A 6-digit OTP code has been sent to ${email}.`);
        }
      } else {
        const res = await login(email, password);
        if (res.requiresVerification) {
          setIsOtpMode(true);
          setSuccess(res.message || `A 6-digit OTP code has been sent to ${email}.`);
        } else {
          onClose();
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setSuccess("");
    try {
      const res = await resendOtp(email);
      setSuccess(res.message || "New 6-digit OTP code sent!");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <button
          className="btn btn-secondary"
          style={{ position: "absolute", top: "16px", right: "16px", padding: "6px 10px" }}
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <h2 style={{ fontSize: "22px", fontWeight: "700", marginBottom: "8px" }}>
          {isOtpMode
            ? "Enter Verification Code"
            : isSignUp
            ? "Create an Account"
            : "Sign In to RandomConnect"}
        </h2>
        <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "20px" }}>
          {isOtpMode
            ? `6-digit code sent to ${email}`
            : "Sign in to save friends and view chat history."}
        </p>

        {error && (
          <div style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#f87171", padding: "10px 14px", borderRadius: "12px", fontSize: "13px", marginBottom: "16px" }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.3)", color: "#34d399", padding: "10px 14px", borderRadius: "12px", fontSize: "13px", marginBottom: "16px" }}>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {isOtpMode ? (
            <div>
              <label style={{ fontSize: "13px", display: "block", marginBottom: "6px" }}>6-Digit OTP Code</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </div>
            </div>
          ) : (
            <>
              {isSignUp && (
                <div>
                  <label style={{ fontSize: "13px", display: "block", marginBottom: "6px" }}>Username</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      placeholder="cooluser123"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}
              <div>
                <label style={{ fontSize: "13px", display: "block", marginBottom: "6px" }}>Gmail Address</label>
                <div className="input-wrapper">
                  <input
                    type="email"
                    placeholder="user@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label style={{ fontSize: "13px", display: "block", marginBottom: "6px" }}>Password</label>
                <div className="input-wrapper">
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: "100%", padding: "12px", marginTop: "10px" }}>
            {loading ? "Processing..." : isOtpMode ? "Verify Code" : isSignUp ? "Sign Up" : "Sign In"}
          </button>
        </form>

        {isOtpMode && (
          <button onClick={handleResend} className="btn btn-secondary" style={{ width: "100%", marginTop: "10px", fontSize: "13px" }}>
            Resend OTP Code
          </button>
        )}

        {!isOtpMode && (
          <p style={{ fontSize: "13px", textAlign: "center", marginTop: "18px", color: "var(--text-muted)" }}>
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              onClick={() => { setIsSignUp(!isSignUp); setError(""); setSuccess(""); }}
              style={{ background: "none", border: "none", color: "var(--primary)", fontWeight: "600", cursor: "pointer" }}
            >
              {isSignUp ? "Sign In" : "Sign Up"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
};
