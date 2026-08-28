import React, { useEffect, useRef } from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";

export const MessagesList = () => {
  const { messages, isPartnerTyping } = useWebRTC();
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isPartnerTyping]);

  return (
    <div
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

        const isYou = msg.sender === "you";
        return (
          <div
            key={index}
            className={`message-bubble ${isYou ? "you" : "stranger"}`}
            role="article"
            aria-label={`${isYou ? "You" : "Stranger"} said`}
          >
            <p>{msg.text}</p>
            {msg.time && (
              <span className={`msg-time ${isYou ? "right" : ""}`}>
                {msg.time}
              </span>
            )}
          </div>
        );
      })}

      {isPartnerTyping && (
        <div className="typing-bubble" aria-label="Stranger is typing">
          <span className="sr-only">Stranger is typing</span>
          <span className="typing-dot" aria-hidden="true" />
          <span className="typing-dot" aria-hidden="true" />
          <span className="typing-dot" aria-hidden="true" />
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};
