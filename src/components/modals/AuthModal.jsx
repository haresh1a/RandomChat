import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { X, Eye, EyeOff } from "lucide-react";

export const AuthModal = ({ isOpen, onClose }) => {
  const { login, register, verifyOtp, resendOtp } = useAuth();

  const [isSignUp,  setIsSignUp]  = useState(false);
  const [isOtpMode, setIsOtpMode] = useState(false);
  const [email,     setEmail]     = useState("");
  const [password,  setPassword]  = useState("");
  const [username,  setUsername]  = useState("");
  const [otpCode,   setOtpCode]   = useState("");
  const [showPw,    setShowPw]    = useState(false);
  const [error,     setError]     = useState("");
  const [success,   setSuccess]   = useState("");
  const [loading,   setLoading]   = useState(false);
  const firstInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(""); setSuccess(""); setLoading(false); setShowPw(false);
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    setTimeout(() => firstInputRef.current?.focus(), 100);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose, isSignUp, isOtpMode]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");

    if (isOtpMode) {
      if (!otpCode || otpCode.length !== 6) {
        setError("Please enter the 6-digit OTP code sent to your email.");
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
          setError("Only Gmail addresses (@gmail.com) are supported for registration.");
          setLoading(false);
          return;
        }
        const res = await register(username, email, password);
        if (res.requiresVerification) {
          setIsOtpMode(true);
          setSuccess(res.message || `A 6-digit code has been sent to ${email}.`);
        }
      } else {
        const res = await login(email, password);
        if (res.requiresVerification) {
          setIsOtpMode(true);
          setSuccess(res.message || `A 6-digit code has been sent to ${email}.`);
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
    setError(""); setSuccess("");
    try {
      const res = await resendOtp(email);
      setSuccess(res.message || "New OTP code sent!");
    } catch (err) {
      setError(err.message);
    }
  };

  const title = isOtpMode
    ? "Check Your Email"
    : isSignUp
    ? "Create an Account"
    : "Welcome Back";

  const subtitle = isOtpMode
    ? `We sent a 6-digit code to ${email}`
    : isSignUp
    ? "Sign up to save friends and chat history."
    : "Sign in to access your account.";

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      aria-describedby="auth-modal-desc"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card">
        <button
          className="btn btn-secondary btn-sm"
          style={{ position: "absolute", top: "16px", right: "16px" }}
          onClick={onClose}
          aria-label="Close sign-in dialog"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <h2 id="auth-modal-title" style={{ fontSize: "22px", fontWeight: "800", marginBottom: "6px" }}>
          {title}
        </h2>
        <p id="auth-modal-desc" style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "22px" }}>
          {subtitle}
        </p>

        {error && (
          <div className="alert alert-error" role="alert" aria-live="polite">
            {error}
          </div>
        )}
        {success && (
          <div className="alert alert-success" role="status" aria-live="polite">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {isOtpMode ? (
            <div>
              <label className="form-label" htmlFor="otp-input">6-Digit Verification Code</label>
              <div className="input-wrapper">
                <input
                  id="otp-input"
                  ref={firstInputRef}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  required
                  autoComplete="one-time-code"
                  aria-required="true"
                  aria-label="6-digit OTP verification code"
                />
              </div>
            </div>
          ) : (
            <>
              {isSignUp && (
                <div>
                  <label className="form-label" htmlFor="auth-username">Username</label>
                  <div className="input-wrapper">
                    <input
                      id="auth-username"
                      ref={isSignUp ? firstInputRef : undefined}
                      type="text"
                      placeholder="cooluser123"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      autoComplete="username"
                      aria-required="true"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="form-label" htmlFor="auth-email">Gmail Address</label>
                <div className="input-wrapper">
                  <input
                    id="auth-email"
                    ref={!isSignUp ? firstInputRef : undefined}
                    type="email"
                    placeholder="you@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    aria-required="true"
                    aria-describedby="email-hint"
                  />
                </div>
                {isSignUp && (
                  <p id="email-hint" style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: "4px" }}>
                    Only Gmail addresses are supported.
                  </p>
                )}
              </div>
              <div>
                <label className="form-label" htmlFor="auth-password">Password</label>
                <div className="input-wrapper">
                  <input
                    id="auth-password"
                    type={showPw ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    aria-required="true"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    style={{
                      background: "none", border: "none",
                      color: "var(--text-dim)", cursor: "pointer",
                      padding: "0 14px", flexShrink: 0, display: "flex", alignItems: "center"
                    }}
                  >
                    {showPw
                      ? <EyeOff size={16} aria-hidden="true" />
                      : <Eye size={16} aria-hidden="true" />
                    }
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: "100%", padding: "12px", marginTop: "4px" }}
            aria-busy={loading}
          >
            {loading
              ? "Processing…"
              : isOtpMode
              ? "Verify Code"
              : isSignUp
              ? "Create Account"
              : "Sign In"}
          </button>
        </form>

        {isOtpMode && (
          <button
            onClick={handleResend}
            className="btn btn-secondary"
            style={{ width: "100%", marginTop: "10px", fontSize: "13px" }}
            aria-label="Resend OTP verification code"
          >
            Resend Code
          </button>
        )}

        {!isOtpMode && (
          <p style={{ fontSize: "13px", textAlign: "center", marginTop: "20px", color: "var(--text-muted)" }}>
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              onClick={() => { setIsSignUp((v) => !v); setError(""); setSuccess(""); }}
              style={{
                background: "none", border: "none",
                color: "var(--primary-light)", fontWeight: "700",
                cursor: "pointer", font: "inherit"
              }}
              aria-label={isSignUp ? "Switch to sign-in form" : "Switch to sign-up form"}
            >
              {isSignUp ? "Sign In" : "Sign Up"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
};
