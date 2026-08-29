import React, { useState, useEffect } from "react";
import { MessageSquare, Menu, X, Volume2, VolumeX, Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSocket } from "../../context/SocketContext.jsx";
import { soundFX } from "../../utils/soundEffects.js";

export const Navbar = ({ onOpenAuth, onOpenPricing, view, onGoHome }) => {
  const { user, logout } = useAuth();
  const { onlineCount, isConnected } = useSocket();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMuted, setIsMuted]   = useState(() => soundFX.isMuted());

  useEffect(() => {
    return soundFX.subscribe((muted) => setIsMuted(muted));
  }, []);

  const toggleSound = () => {
    soundFX.toggleMute();
  };

  const isChat    = view === "chat";
  const countText = onlineCount > 0
    ? `${onlineCount.toLocaleString()} online`
    : isConnected ? "Connected" : "Connecting…";

  const handleLogoClick = (e) => {
    e.preventDefault();
    if (isChat) onGoHome();
  };

  return (
    <header className="app-header" role="banner">
      {/* Brand */}
      <a
        href="/"
        className="brand-logo"
        onClick={handleLogoClick}
        aria-label="RandomChat — go to homepage"
      >
        <div className="brand-logo-icon-wrap" aria-hidden="true">
          <MessageSquare size={19} />
        </div>
        <span>
          Random<span className="highlight">Chat</span>
        </span>
      </a>

      {/* Desktop nav links — only on landing */}
      {!isChat && (
        <nav className="nav-links hide-mobile" aria-label="Main navigation">
          <a href="#how-it-works" className="nav-link">How It Works</a>
          <a href="#chat-modes"   className="nav-link">Chat Modes</a>
          <a href="#safety"       className="nav-link">Safety</a>
          <a href="#faq"          className="nav-link">FAQ</a>
        </nav>
      )}

      {/* Right side actions */}
      <div className="header-actions">
        {/* Sound toggle button */}
        <button
          type="button"
          className={`sound-toggle-btn ${isMuted ? "muted" : ""}`}
          onClick={toggleSound}
          title={isMuted ? "Enable sound effects" : "Mute sound effects"}
          aria-label={isMuted ? "Enable sound effects" : "Mute sound effects"}
        >
          {isMuted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
        </button>

        {/* Online badge */}
        <div className="online-badge" aria-live="polite" aria-label={countText}>
          <span className="pulse-dot" aria-hidden="true" />
          <span className="hide-mobile">{countText}</span>
        </div>

        {/* Auth actions */}
        {user ? (
          <>
            <span
              className="hide-mobile"
              style={{ fontSize: "13px", color: "var(--text-muted)", maxWidth: "110px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
              title={user.username}
            >
              {user.username}
            </span>
            <button
              className="btn btn-secondary btn-sm"
              onClick={logout}
              aria-label="Sign out of your account"
            >
              Sign Out
            </button>
          </>
        ) : (
          <button
            className="btn btn-secondary btn-sm"
            onClick={onOpenAuth}
            aria-label="Sign in or create an account"
          >
            Sign In
          </button>
        )}

        {/* Mobile hamburger */}
        {!isChat && (
          <div style={{ position: "relative" }}>
            <button
              className="nav-hamburger"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              {menuOpen
                ? <X size={18} aria-hidden="true" />
                : <>
                    <span aria-hidden="true" />
                    <span aria-hidden="true" />
                    <span aria-hidden="true" />
                  </>
              }
            </button>

            {menuOpen && (
              <nav
                className="mobile-nav-menu open"
                role="menu"
                aria-label="Mobile navigation"
              >
                <a href="#how-it-works" className="nav-link" role="menuitem" onClick={() => setMenuOpen(false)}>How It Works</a>
                <a href="#chat-modes"   className="nav-link" role="menuitem" onClick={() => setMenuOpen(false)}>Chat Modes</a>
                <a href="#safety"       className="nav-link" role="menuitem" onClick={() => setMenuOpen(false)}>Safety</a>
                <a href="#faq"          className="nav-link" role="menuitem" onClick={() => setMenuOpen(false)}>FAQ</a>
                {!user && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => { setMenuOpen(false); onOpenAuth(); }}
                    style={{ margin: "6px 8px 0" }}
                    role="menuitem"
                    aria-label="Sign in or create account"
                  >
                    Sign In
                  </button>
                )}
              </nav>
            )}
          </div>
        )}

        {/* In chat: back button */}
        {isChat && (
          <button
            className="btn btn-secondary btn-sm"
            onClick={onGoHome}
            aria-label="Go back to home page"
          >
            ← Exit Chat
          </button>
        )}
      </div>
    </header>
  );
};
