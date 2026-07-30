import React, { useState, useEffect } from "react";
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

function AppContent() {
  const { isAgeVerified, gender } = useAuth();
  const [view, setView] = useState("landing"); // "landing" | "chat"

  // Modal states
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isGenderOpen, setIsGenderOpen] = useState(false);
  const [isAgeOpen, setIsAgeOpen] = useState(false);
  const [isPricingOpen, setIsPricingOpen] = useState(false);

  // ─── Back Button Support via History API ────────────────────────────────────
  // Push a history entry when navigating to chat so the browser back button
  // returns to the landing page instead of closing the app / going to prev site.
  useEffect(() => {
    const handlePopState = (e) => {
      // User pressed browser Back — always go to landing view
      setView("landing");
      // Close any open modals too
      setIsAuthOpen(false);
      setIsGenderOpen(false);
      setIsAgeOpen(false);
      setIsPricingOpen(false);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const goToChat = () => {
    // Push a new history state so Back has somewhere to go (returns to landing)
    window.history.pushState({ view: "chat" }, "", window.location.href);
    setView("chat");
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
    <div className="app-container">

      {/* Header Navbar */}
      <Navbar
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenPricing={() => setIsPricingOpen(true)}
      />

      {/* Main Content Area */}
      {view === "landing" ? (
        <Hero onStartMatching={handleStartMatching} />
      ) : (
        <ChatViewport />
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
