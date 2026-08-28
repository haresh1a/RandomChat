import React, { useState, useEffect } from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Send, SkipForward, Square, Flag } from "lucide-react";

const MAX_MSG_LENGTH = 1000;

export const ChatControls = ({ onGoHome, onReport }) => {
  const {
    chatState,
    stopMatching,
    nextPartner,
    sendMessage,
    sendTyping,
  } = useWebRTC();

  const [text, setText] = useState("");

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim() || chatState !== "CONNECTED") return;
    sendMessage(text);
    setText("");
  };

  const handleInputChange = (e) => {
    if (e.target.value.length > MAX_MSG_LENGTH) return;
    setText(e.target.value);
    sendTyping();
  };

  // ESC → skip to next partner
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && (chatState === "CONNECTED" || chatState === "DISCONNECTED")) {
        nextPartner();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chatState, nextPartner]);

  const isSearching    = chatState === "SEARCHING" || chatState === "WAITING";
  const isConnected    = chatState === "CONNECTED";
  const isDisconnected = chatState === "DISCONNECTED" || chatState === "IDLE";

  return (
    <div className="chat-controls">
      <form onSubmit={handleSend} className="controls-form">
        {/* Left: action button + report button */}
        <div className="controls-left">
          {isSearching && (
            <button
              type="button"
              className="btn btn-action searching"
              onClick={stopMatching}
              title="Cancel search"
              aria-label="Cancel partner search"
            >
              <Square size={14} aria-hidden="true" />
              Cancel
            </button>
          )}

          {isConnected && (
            <button
              type="button"
              className="btn btn-action connected"
              onClick={stopMatching}
              title="Stop chat"
              aria-label="Stop current chat"
            >
              <Square size={14} aria-hidden="true" />
              Stop
            </button>
          )}

          {isDisconnected && (
            <button
              type="button"
              className="btn btn-action next-partner"
              onClick={nextPartner}
              title="Find new partner (ESC)"
              aria-label="Find new partner"
            >
              <SkipForward size={14} aria-hidden="true" />
              New Partner
            </button>
          )}

          {/* Report button */}
          {isConnected && (
            <button
              type="button"
              className="btn-tool danger"
              onClick={onReport}
              title="Report this user"
              aria-label="Report this user for inappropriate behavior"
            >
              <Flag size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Message input */}
        <div className="input-wrapper">
          <input
            type="text"
            placeholder={
              isConnected
                ? "Type a message… (Enter to send, Esc for next)"
                : isSearching
                ? "Looking for someone…"
                : "Click 'New Partner' to start"
            }
            value={text}
            onChange={handleInputChange}
            disabled={chatState !== "CONNECTED"}
            aria-label="Message input"
            maxLength={MAX_MSG_LENGTH}
          />
        </div>

        {/* Send button */}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={chatState !== "CONNECTED" || !text.trim()}
          aria-label="Send message"
          style={{ padding: "10px 16px", flexShrink: 0 }}
        >
          <Send size={17} aria-hidden="true" />
        </button>
      </form>

      {/* Keyboard hint */}
      {isConnected && (
        <p style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: "5px", textAlign: "center" }}>
          Press <kbd style={{ background: "rgba(255,255,255,0.08)", padding: "1px 5px", borderRadius: "4px", fontSize: "10px" }}>Esc</kbd> to skip to next partner
        </p>
      )}
    </div>
  );
};
