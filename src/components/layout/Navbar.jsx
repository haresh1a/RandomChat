import React from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSocket } from "../../context/SocketContext.jsx";
import { Crown, User, LogOut, MessageSquare, Send } from "lucide-react";

export const Navbar = ({ onOpenAuth, onOpenPricing }) => {
  const { user, logout } = useAuth();
  const { onlineCount } = useSocket();

  return (
    <header className="app-header">
      <a href="#" className="brand-logo">
        <MessageSquare className="brand-logo-icon" />
        <span>
          Random<span className="highlight">Connect</span>
        </span>
      </a>

      <div className="header-actions">
        <button
          className="btn btn-secondary"
          onClick={onOpenPricing}
          title="View Subscription Plans"
        >
          <Crown className="text-warning" size={16} />
          <span className="hide-mobile">Premium</span>
        </button>

        {user ? (
          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span className="btn btn-secondary" title={`Signed in as ${user.username}`} style={{ maxWidth: "140px" }}>
              <User size={16} className="text-success" />
              <span className="hide-mobile" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.username}</span>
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

        <div className="online-badge">
          <span className="pulse-dot"></span>
          <span>{onlineCount > 0 ? `${onlineCount} Online` : "Connecting..."}</span>
        </div>
      </div>
    </header>
  );
};
