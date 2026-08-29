import React, { useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { VideoViewport } from "./VideoViewport.jsx";
import { VoiceViewport } from "./VoiceViewport.jsx";
import { MessagesList } from "./MessagesList.jsx";
import { ChatControls } from "./ChatControls.jsx";
import { PartnerHeader } from "./PartnerHeader.jsx";

export const ChatViewport = ({ onGoHome, onReport, onBlock }) => {
  const { chatMode } = useAuth();
  const { startMatching, nextPartner } = useWebRTC();

  useEffect(() => {
    startMatching(chatMode);
  }, [chatMode, startMatching]);

  const isMediaMode = chatMode === "video" || chatMode === "voice";

  return (
    <div className="chat-area" role="main" aria-label="Chat interface">
      <div className={`chat-viewport ${isMediaMode ? "media-mode" : ""}`}>
        {/* Media panel — left on desktop, top on mobile */}
        {isMediaMode && (
          <div className="media-panel">
            {chatMode === "video" && (
              <VideoViewport
                onReport={onReport}
                onNext={() => nextPartner(chatMode)}
              />
            )}
            {chatMode === "voice" && (
              <VoiceViewport
                onReport={onReport}
                onNext={() => nextPartner(chatMode)}
              />
            )}
          </div>
        )}

        {/* Chat panel — always visible */}
        <div className="chat-panel">
          {/* Partner info header */}
          <PartnerHeader onReport={onReport} onBlock={onBlock} />

          {/* Messages */}
          <MessagesList />
        </div>
      </div>

      {/* Bottom control bar */}
      <ChatControls
        onGoHome={onGoHome}
        onReport={onReport}
      />
    </div>
  );
};
