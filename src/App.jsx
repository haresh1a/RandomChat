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
import { ReportModal } from "./components/modals/ReportModal.jsx";
import { InterestsModal } from "./components/modals/InterestsModal.jsx";

import { useWebRTC } from "./context/WebRTCContext.jsx";

function AppContent() {
  const { isAgeVerified, gender } = useAuth();
  const { stopMatching, stopLocalTracks, closePeerConnection, nextPartner } = useWebRTC();

  // ─── Hash-based view routing ─────────────────────────────────────────────────
  const getViewFromHash = () =>
    window.location.hash === "#chat" ? "chat" : "landing";

  const [view, setView] = useState(getViewFromHash);

  // Modal states
  const [isAuthOpen,      setIsAuthOpen]      = useState(false);
  const [isGenderOpen,    setIsGenderOpen]    = useState(false);
  const [isAgeOpen,       setIsAgeOpen]       = useState(false);
  const [isPricingOpen,   setIsPricingOpen]   = useState(false);
  const [isReportOpen,    setIsReportOpen]    = useState(false);
  const [isInterestsOpen, setIsInterestsOpen] = useState(false);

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
      if (next === "landing") {
        cleanupMediaAndChat();
        setIsAuthOpen(false);
        setIsGenderOpen(false);
        setIsAgeOpen(false);
        setIsPricingOpen(false);
        setIsReportOpen(false);
        setIsInterestsOpen(false);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [cleanupMediaAndChat]);

  // Navigate to chat
  const goToChat = () => {
    window.location.hash = "chat";
    setView("chat");
  };

  // Navigate to landing
  const goToLanding = () => {
    cleanupMediaAndChat();
    window.location.hash = "";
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

  // After report submitted: auto-skip to next partner
  const handleReportSubmitted = () => {
    setIsReportOpen(false);
    if (nextPartner) nextPartner();
  };

  // Block = skip immediately (client-side only for now)
  const handleBlock = () => {
    if (nextPartner) nextPartner();
  };

  return (
    <div className={`app-container${view === "chat" ? " chat-mode" : ""}`}>

      {/* Navbar */}
      <Navbar
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenPricing={() => setIsPricingOpen(true)}
        view={view}
        onGoHome={goToLanding}
      />

      {/* Main Content */}
      {view === "landing" ? (
        <Hero
          onStartChat={handleStartMatching}
          onOpenInterests={() => setIsInterestsOpen(true)}
        />
      ) : (
        <ChatViewport
          onGoHome={goToLanding}
          onReport={() => setIsReportOpen(true)}
          onBlock={handleBlock}
        />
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
      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        onSubmit={handleReportSubmitted}
      />
      <InterestsModal
        isOpen={isInterestsOpen}
        onClose={() => setIsInterestsOpen(false)}
      />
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
