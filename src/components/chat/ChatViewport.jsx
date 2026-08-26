import React, { useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useWebRTC } from "../../context/WebRTCContext.jsx";
import { VideoViewport } from "./VideoViewport.jsx";
import { VoiceViewport } from "./VoiceViewport.jsx";
import { MessagesList } from "./MessagesList.jsx";
import { ChatControls } from "./ChatControls.jsx";

export const ChatViewport = ({ onGoHome }) => {
  const { chatMode } = useAuth();
  const { chatState, startMatching } = useWebRTC();

  useEffect(() => {
    startMatching();
    return () => {
      // Clean up when leaving chat view
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    // Uses flex:1 + min-height:0 so it fills the remaining height after the Navbar
    // without overflowing — no fixed px / vh values needed.
    <div className="chat-area">
      <div className="chat-viewport">
        {chatMode === "video" && <VideoViewport />}
        {chatMode === "voice" && <VoiceViewport />}
        <MessagesList />
      </div>
      <ChatControls onGoHome={onGoHome} />
    </div>
  );
};
