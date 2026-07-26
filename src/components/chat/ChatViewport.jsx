import React, { useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { VideoViewport } from "./VideoViewport.jsx";
import { VoiceViewport } from "./VoiceViewport.jsx";
import { MessagesList } from "./MessagesList.jsx";
import { ChatControls } from "./ChatControls.jsx";

export const ChatViewport = () => {
  const { chatMode } = useAuth();
  const { chatState, startMatching } = useWebRTC();

  useEffect(() => {
    if (chatState === "IDLE") {
      startMatching();
    }
  }, [chatState, startMatching]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 90px)", width: "100%" }}>
      <div className="chat-viewport">
        {chatMode === "video" && <VideoViewport />}
        {chatMode === "voice" && <VoiceViewport />}
        <MessagesList />
      </div>
      <ChatControls />
    </div>
  );
};
