import React, { useEffect, useRef } from "react";
import { useWebRTC } from "../../context/WebRTCContext.jsx";

export const MessagesList = () => {
  const { messages, isPartnerTyping } = useWebRTC();
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isPartnerTyping]);

  return (
    <div className="messages-container">
      {messages.map((msg, index) => {
        if (msg.sender === "system") {
          return (
            <div key={index} className="system-card">
              {msg.text}
            </div>
          );
        }

        const isYou = msg.sender === "you";
        return (
          <div key={index} className={`message-bubble ${isYou ? "you" : "stranger"}`}>
            <p>{msg.text}</p>
            {msg.time && (
              <span style={{ fontSize: "10px", opacity: 0.7, marginTop: "4px", display: "block", textAlign: isYou ? "right" : "left" }}>
                {msg.time}
              </span>
            )}
          </div>
        );
      })}

      {isPartnerTyping && (
        <div className="message-bubble stranger" style={{ fontStyle: "italic", opacity: 0.8 }}>
          Stranger is typing...
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};
