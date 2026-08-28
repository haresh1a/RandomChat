import React from "react";
import { MessageSquare } from "lucide-react";

export const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer" role="contentinfo" aria-label="Site footer">
      <div className="footer-inner">
        {/* Brand */}
        <div className="footer-brand">
          <a href="/" className="brand-logo" aria-label="RandomChat homepage" style={{ fontSize: "17px" }}>
            <MessageSquare size={20} className="brand-logo-icon" aria-hidden="true" />
            Random<span className="highlight">Chat</span>
          </a>
          <p className="footer-brand-desc">
            A free, anonymous platform to meet new people through text, voice, or video. 18+ only.
          </p>
        </div>

        {/* Product */}
        <nav className="footer-col" aria-label="Product links">
          <h5>Product</h5>
          <ul>
            <li><a href="/#how-it-works">How It Works</a></li>
            <li><a href="/#chat-modes">Chat Modes</a></li>
            <li><a href="/#safety">Safety</a></li>
            <li><a href="/faq">FAQ</a></li>
          </ul>
        </nav>

        {/* Legal */}
        <nav className="footer-col" aria-label="Legal links">
          <h5>Legal</h5>
          <ul>
            <li><a href="/privacy">Privacy Policy</a></li>
            <li><a href="/terms">Terms of Service</a></li>
          </ul>
        </nav>

        {/* Community */}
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
                Telegram Bot
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="footer-bottom">
        <span>© {year} RandomChat · All rights reserved.</span>
        <span>18+ Only · Anonymous · No Registration</span>
      </div>
    </footer>
  );
};
