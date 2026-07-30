import React from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSocket } from "../../context/SocketContext.jsx";
import { Crown, User, LogOut, MessageSquare, Send, Home } from "lucide-react";

export const Navbar = ({ onOpenAuth, onOpenPricing, view, onGoHome }) => {
  const { user, logout } = useAuth();
  const { onlineCount } = useSocket();

  return (
    <header className="app-header">
      {/* Logo — clicking goes home when in chat */}
      <a
        href="#"
        className="brand-logo"
        onClick={(e) => {
          e.preventDefault();
          if (view === "chat" && onGoHome) onGoHome();
        }}
        title={view === "chat" ? "Back to Home" : "RandomConnect"}
      >
        <MessageSquare className="brand-logo-icon" />
        <span>
          Random<span className="highlight">Connect</span>
        </span>
      </a>

      <div className="header-actions">
        {/* In chat view — show a Home button for easy navigation back */}
        {view === "chat" && (
          <button
            className="btn btn-secondary"
            onClick={onGoHome}
            title="Go Back to Home"
            style={{ padding: "8px 14px" }}
          >
            <Home size={16} />
            <span className="hide-mobile">Home</span>
          </button>
        )}

        {/* Premium button — only show on landing */}
        {view !== "chat" && (
          <button
            className="btn btn-secondary"
            onClick={onOpenPricing}
            title="View Subscription Plans"
          >
            <Crown className="text-warning" size={16} />
            <span className="hide-mobile">Premium</span>
          </button>
        )}

        {user ? (
          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span
              className="btn btn-secondary"
              title={`Signed in as ${user.username}`}
              style={{ maxWidth: "140px" }}
            >
              <User size={16} className="text-success" />
              <span
                className="hide-mobile"
                style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
              >
                {user.username}
              </span>
            </span>
            <button
              className="btn btn-danger-soft"
              onClick={logout}
              title="Sign Out"
            >
              <LogOut size={16} />
              <span className="hide-mobile">Logout</span>
            </button>
          </div>
        ) : (
          <button className="btn btn-secondary" onClick={onOpenAuth}>
            <User size={16} />
            <span>Sign In</span>
          </button>
        )}

        {/* Telegram bot link — only on landing */}
        {view !== "chat" && (
          <a
            href="http://t.me/RandomConnectXOBot"
            target="_blank"
            rel="noreferrer"
            className="btn btn-telegram hide-mobile"
            title="Chat on Telegram"
          >
            <Send size={14} />
            <span>Bot</span>
          </a>
        )}

        <div className="online-badge">
          <span className="pulse-dot"></span>
          <span>{onlineCount > 0 ? `${onlineCount} Online` : "Connecting..."}</span>
        </div>
      </div>
    </header>
  );
};
