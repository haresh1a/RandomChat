import React, { useState, useEffect } from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Send, Play, Square, SkipForward } from "lucide-react";

export const ChatControls = () => {
  const {
    chatState,
    startMatching,
    stopMatching,
    nextPartner,
    sendMessage,
    sendTyping
  } = useWebRTC();

  const [text, setText] = useState("");

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendMessage(text);
    setText("");
  };

  const handleInputChange = (e) => {
    setText(e.target.value);
    sendTyping();
  };

  // Keyboard shortcut: ESC skips to next partner
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (chatState === "CONNECTED" || chatState === "DISCONNECTED") {
          nextPartner();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [chatState, nextPartner]);

  return (
    <div className="chat-controls">
      <form onSubmit={handleSend} className="controls-form">
        {chatState === "IDLE" && (
          <button
            type="button"
            className="btn btn-action btn-primary"
            onClick={startMatching}
          >
            <Play size={16} fill="currentColor" />
            <span>Start</span>
          </button>
        )}

        {(chatState === "SEARCHING" || chatState === "WAITING") && (
          <button
            type="button"
            className="btn btn-action searching"
            onClick={stopMatching}
          >
            <Square size={16} />
            <span>Cancel</span>
          </button>
        )}

        {chatState === "CONNECTED" && (
          <button
            type="button"
            className="btn btn-action connected"
            onClick={nextPartner}
          >
            <Square size={16} />
            <span>Stop</span>
          </button>
        )}

        {chatState === "DISCONNECTED" && (
          <button
            type="button"
            className="btn btn-action next-partner"
            onClick={nextPartner}
          >
            <SkipForward size={16} />
            <span>Next</span>
          </button>
        )}

        <div className="input-wrapper">
          <input
            type="text"
            placeholder={
              chatState === "CONNECTED"
                ? "Type a message... (Press Enter to send, Esc for next)"
                : "Connect to start chatting..."
            }
            value={text}
            onChange={handleInputChange}
            disabled={chatState !== "CONNECTED"}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={chatState !== "CONNECTED" || !text.trim()}
          style={{ padding: "10px 18px" }}
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};
