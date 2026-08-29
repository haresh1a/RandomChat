import React, { useEffect, useRef } from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { Sparkles } from "lucide-react";
import { soundFX } from "../../utils/soundEffects.js";

const ICEBREAKERS = [
  "👋 Hey! Where are you chatting from?",
  "🎮 What games are you playing lately?",
  "🎵 What kind of music do you listen to?",
  "🍿 Best movie or TV show you watched recently?",
  "✈️ If you could travel anywhere right now, where to?",
  "🍕 What's your ultimate comfort food?",
];

export const MessagesList = () => {
  const { messages, isPartnerTyping, chatState, sendMessage } = useWebRTC();
  const containerRef = useRef(null);
  const prevMsgCountRef = useRef(messages.length);

  const isConnected = chatState === "CONNECTED";

  // Smoothly scroll only within the container on new messages — never scroll the browser window
  useEffect(() => {
    if (containerRef.current) {
      const el = containerRef.current;
      // Use direct scrollTop for immediate responsiveness without shifting window focus
      el.scrollTo({
        top: el.scrollHeight,
        behavior: "smooth"
      });
    }

    // Sound effect on new incoming message from partner
    if (messages.length > prevMsgCountRef.current) {
      const lastMsg = messages[messages.length - 1];
      if (
        lastMsg &&
        typeof lastMsg.sender === "string" &&
        lastMsg.sender.toLowerCase() !== "you" &&
        lastMsg.sender !== "system"
      ) {
        soundFX.playMessageReceived();
      }
    }
    prevMsgCountRef.current = messages.length;
  }, [messages]);

  const handleSendIcebreaker = (text) => {
    if (isConnected && sendMessage) {
      sendMessage(text);
      soundFX.playMessageSent();
    }
  };

  const showIcebreakers = isConnected && messages.filter((m) => m.sender !== "system").length === 0;

  return (
    <div
      ref={containerRef}
      className="messages-container"
      role="log"
      aria-live="polite"
      aria-label="Chat messages"
    >
      {messages.map((msg, index) => {
        if (msg.sender === "system") {
          return (
            <div key={index} className="system-card" aria-live="polite">
              <span aria-hidden="true" style={{ fontSize: "14px" }}>
                {msg.text.startsWith("🎉") ? "🎉"
                  : msg.text.startsWith("❌") ? "❌"
                  : msg.text.startsWith("⏹") ? "⏹"
                  : "•"}
              </span>
              <span>{msg.text.replace(/^[🎉❌⏹🔍]\s*/, "")}</span>
            </div>
          );
        }

        const isYou = typeof msg.sender === "string" && msg.sender.toLowerCase() === "you";
        return (
          <div
            key={index}
            className={`message-bubble ${isYou ? "you" : "stranger"}`}
            role="article"
            aria-label={`${isYou ? "You" : (msg.sender || "Stranger")} said`}
          >
            {!isYou && msg.sender && msg.sender !== "Stranger" && msg.sender !== "stranger" && (
              <span className="msg-sender-name">{msg.sender}</span>
            )}
            <p className="msg-text">{msg.text}</p>
            {msg.time && (
              <span className={`msg-time ${isYou ? "right" : ""}`}>
                {msg.time}
              </span>
            )}
          </div>
        );
      })}

      {/* Icebreaker prompts if conversation just started */}
      {showIcebreakers && (
        <div className="icebreakers-wrap" style={{ marginTop: "auto", animation: "fadeIn 0.3s ease" }}>
          <div className="icebreakers-title">
            <Sparkles size={13} aria-hidden="true" />
            <span>Conversation Starters — Tap to Send</span>
          </div>
          <div className="icebreakers-scroll">
            {ICEBREAKERS.map((text, i) => (
              <button
                key={i}
                type="button"
                className="icebreaker-chip"
                onClick={() => handleSendIcebreaker(text)}
                aria-label={`Send starter: ${text}`}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Typing dots */}
      {isPartnerTyping && (
        <div className="typing-bubble" aria-label="Stranger is typing">
          <span className="sr-only">Stranger is typing</span>
          <span className="typing-dot" aria-hidden="true" />
          <span className="typing-dot" aria-hidden="true" />
          <span className="typing-dot" aria-hidden="true" />
        </div>
      )}
    </div>
  );
};
