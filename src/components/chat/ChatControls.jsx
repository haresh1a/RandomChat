import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Send, SkipForward, Square, Flag, Smile } from "lucide-react";
import { soundFX } from "../../utils/soundEffects.js";

const MAX_MSG_LENGTH = 1000;
const QUICK_EMOJIS = ["👋", "😂", "❤️", "🔥", "👏", "😮", "✨"];

export const ChatControls = ({ onGoHome, onReport }) => {
  const { chatMode } = useAuth();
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
    soundFX.playMessageSent();
    setText("");
  };

  const handleQuickEmoji = (emoji) => {
    if (chatState !== "CONNECTED") return;
    sendMessage(emoji);
    soundFX.playMessageSent();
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
        nextPartner(chatMode);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chatState, chatMode, nextPartner]);

  const isSearching    = chatState === "SEARCHING" || chatState === "WAITING";
  const isConnected    = chatState === "CONNECTED";
  const isDisconnected = chatState === "DISCONNECTED" || chatState === "IDLE";

  return (
    <div className="chat-controls">
      {/* Quick Emoji Bar when connected */}
      {isConnected && (
        <div className="reaction-bar" role="toolbar" aria-label="Quick reactions">
          <Smile size={14} style={{ color: "var(--text-dim)", marginLeft: "4px" }} aria-hidden="true" />
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="reaction-emoji-btn"
              onClick={() => handleQuickEmoji(emoji)}
              aria-label={`Send ${emoji} reaction`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSend} className="controls-form">
        {/* Left Action Button (Cancel / Stop / Next Partner) */}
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
              onClick={() => nextPartner(chatMode)}
              title="Find new partner (ESC)"
              aria-label="Find new partner"
            >
              <SkipForward size={14} aria-hidden="true" />
              New Partner
            </button>
          )}
        </div>

        {/* Message Input */}
        <div className="input-wrapper">
          <input
            type="text"
            placeholder={
              isConnected
                ? "Type a message… (Enter to send, Esc for next partner)"
                : isSearching
                ? "Looking for someone new…"
                : "Click 'New Partner' to connect"
            }
            value={text}
            onChange={handleInputChange}
            disabled={chatState !== "CONNECTED"}
            aria-label="Message input"
            maxLength={MAX_MSG_LENGTH}
          />
        </div>

        {/* Send Button */}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={chatState !== "CONNECTED" || !text.trim()}
          aria-label="Send message"
          style={{ padding: "11px 18px", flexShrink: 0 }}
        >
          <Send size={17} aria-hidden="true" />
        </button>
      </form>

      {/* Keyboard Shortcut Hint */}
      {isConnected && (
        <p style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: "6px", textAlign: "center" }}>
          Press <kbd style={{ background: "rgba(255,255,255,0.08)", padding: "1px 6px", borderRadius: "4px", fontSize: "10px", color: "var(--text-muted)" }}>Esc</kbd> to skip to next partner
        </p>
      )}
    </div>
  );
};
