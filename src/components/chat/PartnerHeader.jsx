import React, { useState, useEffect } from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { User, Lock, Clock, Flag, UserX } from "lucide-react";

export const PartnerHeader = ({ onReport, onBlock }) => {
  const { chatState, strangerInfo } = useWebRTC();
  const [seconds, setSeconds] = useState(0);

  const isConnected    = chatState === "CONNECTED";
  const isWaiting      = chatState === "WAITING" || chatState === "SEARCHING";
  const isDisconnected = chatState === "DISCONNECTED";

  // Session duration timer
  useEffect(() => {
    let timer;
    if (isConnected) {
      setSeconds(0);
      timer = setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } else {
      setSeconds(0);
    }
    return () => clearInterval(timer);
  }, [isConnected]);

  const formatTimer = (sec) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins < 10 ? "0" : ""}${mins}:${s < 10 ? "0" : ""}${s}`;
  };

  const statusText = isConnected
    ? "Connected"
    : isWaiting
    ? "Finding someone…"
    : isDisconnected
    ? "Partner left"
    : "Ready";

  const statusClass = isConnected ? "connected" : isWaiting ? "waiting" : "";
  const isBothAuth = Boolean(strangerInfo?.partnerUserId);
  const partnerName = isBothAuth && strangerInfo?.partnerName ? strangerInfo.partnerName : "Stranger";
  const partnerGender = strangerInfo?.partnerGender;
  const genderLabel = partnerGender === "Male" ? " ♂" : partnerGender === "Female" ? " ♀" : "";

  return (
    <div className="partner-header" role="banner" aria-label="Chat partner information">
      <div className="partner-info">
        <div
          className="partner-avatar"
          aria-hidden="true"
          style={isConnected ? {} : { background: "rgba(255,255,255,0.08)" }}
        >
          {isConnected ? (partnerName[0] || <User size={18} />) : <User size={16} style={{ opacity: 0.4 }} />}
        </div>
        <div>
          <div className="partner-name">
            <span>{isConnected ? `${partnerName}${genderLabel}`.trim() : isWaiting ? "Searching…" : "No partner"}</span>
            {isConnected && (
              <span className="partner-hud-badge" title="Direct peer-to-peer encrypted connection">
                <Lock size={10} style={{ color: "var(--neon-cyan)" }} aria-hidden="true" />
                <span>P2P</span>
              </span>
            )}
          </div>
          <div className={`partner-status ${statusClass}`} aria-live="polite">
            <span className="pulse-dot" style={{ width: "6px", height: "6px", background: isConnected ? "var(--success)" : isWaiting ? "var(--warning)" : "var(--text-dim)" }} />
            <span>{statusText}</span>
            {isConnected && (
              <span style={{ color: "var(--text-dim)", marginLeft: "4px" }}>
                • {formatTimer(seconds)}
              </span>
            )}
          </div>
        </div>
      </div>

      {isConnected && (
        <div className="partner-actions">
          <button
            className="btn btn-danger btn-sm"
            onClick={onReport}
            title="Report this user"
            aria-label="Report this user for inappropriate behavior"
          >
            <Flag size={13} aria-hidden="true" />
            <span className="hide-mobile">Report</span>
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={onBlock}
            title="Skip and block this user"
            aria-label="Skip to next partner"
          >
            <UserX size={13} aria-hidden="true" />
            <span className="hide-mobile">Block</span>
          </button>
        </div>
      )}
    </div>
  );
};
