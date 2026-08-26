import React, { useState, useEffect, useCallback } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { SocketProvider } from "./context/SocketContext.jsx";
import { WebRTCProvider } from "./context/WebRTCContext.jsx";

import { Navbar } from "./components/layout/Navbar.jsx";
import { Hero } from "./components/landing/Hero.jsx";
import { ChatViewport } from "./components/chat/ChatViewport.jsx";

import { AuthModal } from "./components/modals/AuthModal.jsx";
import { GenderModal } from "./components/modals/GenderModal.jsx";
import { AgeModal } from "./components/modals/AgeModal.jsx";
import { PricingModal } from "./components/modals/PricingModal.jsx";

import { useWebRTC } from "./context/WebRTCContext.jsx";

function AppContent() {
  const { isAgeVerified, gender } = useAuth();
  const { stopMatching, stopLocalTracks, closePeerConnection } = useWebRTC();

  // ─── Hash-based view routing ────────────────────────────────────────────────
  // We use the URL hash (#chat / #home) as the source of truth for the current
  // view. This way the browser's native Back button always works correctly on
  // ALL platforms (Android, iOS, Desktop) because a hash change IS a real URL
  // change that the browser tracks in its history stack.
  const getViewFromHash = () =>
    window.location.hash === "#chat" ? "chat" : "landing";

  const [view, setView] = useState(getViewFromHash);

  // Modal states
  const [isAuthOpen, setIsAuthOpen]     = useState(false);
  const [isGenderOpen, setIsGenderOpen] = useState(false);
  const [isAgeOpen, setIsAgeOpen]       = useState(false);
  const [isPricingOpen, setIsPricingOpen] = useState(false);

  // Stop camera, mic, and matching when returning to landing
  const cleanupMediaAndChat = useCallback(() => {
    if (stopMatching) stopMatching();
    if (stopLocalTracks) stopLocalTracks();
    if (closePeerConnection) closePeerConnection();
  }, [stopMatching, stopLocalTracks, closePeerConnection]);

  // Listen for hash changes (fires on Back / Forward button reliably on mobile)
  useEffect(() => {
    const onHashChange = () => {
      const next = getViewFromHash();
      setView(next);
      // Close any open modals and release camera/mic when navigating back to home
      if (next === "landing") {
        cleanupMediaAndChat();
        setIsAuthOpen(false);
        setIsGenderOpen(false);
        setIsAgeOpen(false);
        setIsPricingOpen(false);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [cleanupMediaAndChat]);

  // Navigate to chat — sets hash which pushes a real browser history entry
  const goToChat = () => {
    window.location.hash = "chat";   // Browser records /#chat in history
    setView("chat");
  };

  // Navigate to landing — clears hash (Back-safe) and releases camera/mic
  const goToLanding = () => {
    cleanupMediaAndChat();
    window.location.hash = "";       // Back to /#  (no hash)
    setView("landing");
  };

  const handleStartMatching = () => {
    if (!gender) {
      setIsGenderOpen(true);
    } else if (!isAgeVerified) {
      setIsAgeOpen(true);
    } else {
      goToChat();
    }
  };

  const handleGenderSelected = () => {
    setIsGenderOpen(false);
    if (!isAgeVerified) {
      setIsAgeOpen(true);
    } else {
      goToChat();
    }
  };

  const handleAgeConfirmed = () => {
    setIsAgeOpen(false);
    goToChat();
  };

  return (
    // Add "chat-mode" class when in chat so CSS can apply full-height layout
    <div className={`app-container${view === "chat" ? " chat-mode" : ""}`}>

      {/* Header Navbar */}
      <Navbar
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenPricing={() => setIsPricingOpen(true)}
        view={view}
        onGoHome={goToLanding}
      />

      {/* Main Content Area */}
      {view === "landing" ? (
        <Hero onStartMatching={handleStartMatching} />
      ) : (
        <ChatViewport onGoHome={goToLanding} />
      )}

      {/* Modals */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      <GenderModal
        isOpen={isGenderOpen}
        onClose={() => setIsGenderOpen(false)}
        onGenderSelected={handleGenderSelected}
      />
      <AgeModal
        isOpen={isAgeOpen}
        onConfirm={handleAgeConfirmed}
        onDecline={() => setIsAgeOpen(false)}
      />
      <PricingModal isOpen={isPricingOpen} onClose={() => setIsPricingOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <WebRTCProvider>
          <AppContent />
        </WebRTCProvider>
      </SocketProvider>
    </AuthProvider>
  );
}
