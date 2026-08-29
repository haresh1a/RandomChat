import React, { useState } from "react";
import { ChevronDown, HelpCircle, Shield, Lock, EyeOff, Smartphone, Zap } from "lucide-react";

const FAQ_ITEMS = [
  {
    icon: <Lock size={18} aria-hidden="true" />,
    question: "Is RandomChat truly 100% anonymous?",
    answer:
      "Yes! You are never required to enter a real name, phone number, or profile picture. When you connect, you are simply matched as an anonymous participant. Messages are ephemeral and live in memory only for the duration of the chat."
  },
  {
    icon: <EyeOff size={18} aria-hidden="true" />,
    question: "How does the AI Face Privacy Blur protect me in video mode?",
    answer:
      "Our client-side AI privacy engine continuously processes your video on your device before transmission. It keeps your face blurred by default so you can connect comfortably without revealing your identity until you choose to unblur."
  },
  {
    icon: <Shield size={18} aria-hidden="true" />,
    question: "Are video calls and chat logs recorded or saved?",
    answer:
      "Never. All video and voice streams connect directly peer-to-peer (P2P) using end-to-end encrypted WebRTC channels. We do not record video, audio, or archive text transcripts on our servers."
  },
  {
    icon: <Smartphone size={18} aria-hidden="true" />,
    question: "Does it work on mobile phones without installing an app?",
    answer:
      "Yes! RandomChat is built as a lightning-fast responsive web application that runs directly in any modern mobile browser (Safari, Chrome, Firefox) on iOS and Android with full camera and microphone support."
  },
  {
    icon: <Zap size={18} aria-hidden="true" />,
    question: "How does matching work and can I filter by interests?",
    answer:
      "Our matchmaking queue pairs you with someone who chose the same mode (Text, Voice, or Video). You can also set optional gender preferences and select up to 5 interest tags to find people who share your hobbies."
  }
];

export const FaqAccordion = () => {
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (idx) => {
    setOpenIndex((cur) => (cur === idx ? -1 : idx));
  };

  return (
    <section className="section faq-section" id="faq" aria-labelledby="faq-heading">
      <div className="section-inner">
        <div style={{ textAlign: "center", marginBottom: "36px" }}>
          <span className="section-label">
            <HelpCircle size={14} aria-hidden="true" />
            Frequently Asked Questions
          </span>
          <h2 id="faq-heading" className="section-heading">
            Got questions?<br />We have answers.
          </h2>
          <p className="section-subtext" style={{ margin: "0 auto" }}>
            Everything you need to know about anonymity, safety, and matchmaking.
          </p>
        </div>

        <div className="faq-accordion" role="region" aria-label="FAQ Accordion">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className={`faq-item ${isOpen ? "open" : ""}`}
              >
                <button
                  type="button"
                  className="faq-question"
                  onClick={() => toggle(index)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${index}`}
                >
                  <div className="faq-question-content">
                    <span className="faq-icon">{item.icon}</span>
                    <span className="faq-title">{item.question}</span>
                  </div>
                  <ChevronDown
                    size={18}
                    className={`faq-chevron ${isOpen ? "rotated" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id={`faq-answer-${index}`}
                  className={`faq-answer-wrapper ${isOpen ? "expanded" : ""}`}
                  role="region"
                  aria-labelledby={`faq-question-${index}`}
                >
                  <div className="faq-answer">
                    <p>{item.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
