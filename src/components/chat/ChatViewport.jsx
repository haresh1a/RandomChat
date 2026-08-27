import React, { useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { VideoViewport } from "./VideoViewport.jsx";
import { VoiceViewport } from "./VoiceViewport.jsx";
import { MessagesList } from "./MessagesList.jsx";
import { ChatControls } from "./ChatControls.jsx";

export const ChatViewport = ({ onGoHome }) => {
  const { chatMode } = useAuth();
  const { startMatching } = useWebRTC();

  useEffect(() => {
    startMatching();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isMediaMode = chatMode === "video" || chatMode === "voice";

  return (
    <div className="chat-area">
      {/*
        Layout strategy:
        - Text mode:  single column — messages fill the space, controls at bottom.
        - Video/Voice: two-column split — media panel LEFT, chat panel RIGHT.
          This ensures the video/voice UI is always visible even while typing.
      */}
      <div className={`chat-viewport ${isMediaMode ? "media-mode" : ""}`}>
        {/* Left / top panel — only rendered in video or voice mode */}
        {isMediaMode && (
          <div className="media-panel">
            {chatMode === "video" && <VideoViewport />}
            {chatMode === "voice" && <VoiceViewport />}
          </div>
        )}

        {/* Right / bottom panel — always present */}
        <div className="chat-panel">
          <MessagesList />
        </div>
      </div>

      <ChatControls onGoHome={onGoHome} />
    </div>
  );
};
