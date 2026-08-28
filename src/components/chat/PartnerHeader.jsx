import React from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { User, Clock } from "lucide-react";

export const PartnerHeader = ({ onReport, onBlock }) => {
  const { chatState, strangerInfo } = useWebRTC();

  const isConnected    = chatState === "CONNECTED";
  const isWaiting      = chatState === "WAITING" || chatState === "SEARCHING";
  const isDisconnected = chatState === "DISCONNECTED";
  const isIdle         = chatState === "IDLE";

  const statusText = isConnected
    ? "Connected"
    : isWaiting
    ? "Finding someone…"
    : isDisconnected
    ? "Disconnected"
    : "Ready";

  const statusClass = isConnected ? "connected" : isWaiting ? "waiting" : "";

  const partnerName = strangerInfo?.partnerName || "Stranger";
  const partnerGender = strangerInfo?.partnerGender;
  const genderLabel = partnerGender === "Male" ? "♂" : partnerGender === "Female" ? "♀" : "";

  return (
    <div className="partner-header" role="banner" aria-label="Chat partner information">
      <div className="partner-info">
        <div
          className="partner-avatar"
          aria-hidden="true"
          style={isConnected ? {} : { background: "rgba(255,255,255,0.08)" }}
        >
          {isConnected ? (partnerName[0] || <User size={16} />) : <User size={14} style={{ opacity: 0.4 }} />}
        </div>
        <div>
          <div className="partner-name">
            {isConnected ? `${partnerName} ${genderLabel}`.trim() : isWaiting ? "Searching…" : "No partner"}
          </div>
          <div className={`partner-status ${statusClass}`} aria-live="polite">
            {statusText}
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
            Report
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={onBlock}
            title="Skip and block this user"
            aria-label="Skip to next partner"
          >
            Block
          </button>
        </div>
      )}
    </div>
  );
};
