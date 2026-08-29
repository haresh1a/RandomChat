import React from "react";
import { MessageSquare, ShieldCheck, Heart, Radio } from "lucide-react";

export const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer" role="contentinfo" aria-label="Site footer">
      <div className="footer-inner">
        {/* Brand Column */}
        <div className="footer-brand">
          <a href="/" className="brand-logo" aria-label="RandomChat homepage">
            <div className="brand-logo-icon-wrap" style={{ width: "30px", height: "30px" }} aria-hidden="true">
              <MessageSquare size={16} />
            </div>
            <span>
              Random<span className="highlight">Chat</span>
            </span>
          </a>
          <p className="footer-brand-desc">
            A privacy-first, free, anonymous platform to meet new people through text, voice, or video. 18+ only.
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--success)" }}>
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Encrypted WebRTC P2P</span>
          </div>
        </div>

        {/* Product Column */}
        <nav className="footer-col" aria-label="Product navigation">
          <h5>Product</h5>
          <ul>
            <li><a href="/#how-it-works">How It Works</a></li>
            <li><a href="/#chat-modes">Chat Modes</a></li>
            <li><a href="/#safety">Safety & Privacy</a></li>
            <li><a href="/#faq">FAQ</a></li>
          </ul>
        </nav>

        {/* Legal Column */}
        <nav className="footer-col" aria-label="Legal navigation">
          <h5>Legal</h5>
          <ul>
            <li><a href="/privacy">Privacy Policy</a></li>
            <li><a href="/terms">Terms of Service</a></li>
            <li><a href="/faq">Guidelines</a></li>
          </ul>
        </nav>

        {/* Community Column */}
        <nav className="footer-col" aria-label="Community links">
          <h5>Community</h5>
          <ul>
            <li>
              <a
                href="https://t.me/RandomChatXOBot"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Join our Telegram community (opens in new tab)"
              >
                Telegram Channel
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="footer-bottom">
        <span>© {year} RandomChat · All rights reserved.</span>
        <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span>Crafted for privacy & connection</span>
        </span>
      </div>
    </footer>
  );
};
