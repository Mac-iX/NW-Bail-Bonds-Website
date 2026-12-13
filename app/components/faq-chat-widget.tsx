"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { PHONE_DISPLAY, PHONE_LINK } from "@/app/lib/site";

type ChatErrorCode = "INVALID_QUESTION" | "RATE_LIMITED" | "PROVIDER_UNAVAILABLE";
type ChatReply = { answer: string; simulated: boolean };
type ChatError = { error: string; code: ChatErrorCode };
type Message = {
  id: number;
  role: "visitor" | "assistant";
  text: string;
  simulated?: boolean;
};
type ChatStatus = "idle" | "loading" | "service-error" | "rate-limited" | "invalid-question";

const welcomeMessage =
  "I can explain the general Montana bail-bond process and help you find a practical next step. For advice about a specific case, call our team.";

function isChatReply(value: unknown): value is ChatReply {
  return typeof value === "object" && value !== null &&
    "answer" in value && typeof value.answer === "string" &&
    "simulated" in value && typeof value.simulated === "boolean";
}

function isChatError(value: unknown): value is ChatError {
  if (typeof value !== "object" || value === null || !("code" in value) || !("error" in value)) return false;
  const code = value.code;
  return (code === "INVALID_QUESTION" || code === "RATE_LIMITED" || code === "PROVIDER_UNAVAILABLE") &&
    typeof value.error === "string";
}

export function FaqChatWidget({ enabled = false }: { enabled?: boolean } = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [failedQuestion, setFailedQuestion] = useState("");
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messageListRef = useRef<HTMLDivElement>(null);
  const nextMessageId = useRef(1);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      wasOpen.current = true;
    } else if (wasOpen.current) {
      launcherRef.current?.focus();
      wasOpen.current = false;
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [isOpen, messages, status]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  function addMessage(role: Message["role"], text: string, simulated = false) {
    const id = nextMessageId.current++;
    setMessages((current) => [...current, { id, role, text, simulated }]);
  }

  async function sendQuestion(rawQuestion: string) {
    const trimmedQuestion = rawQuestion.trim();
    if (!trimmedQuestion || status === "loading") return;

    setQuestion("");
    setStatus("loading");
    setStatusMessage("");
    setFailedQuestion("");
    addMessage("visitor", trimmedQuestion);

    try {
      const response = await fetch("/api/faq-chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: trimmedQuestion }),
      });
      const payload: unknown = await response.json();

      if (response.ok && isChatReply(payload)) {
        addMessage("assistant", payload.answer, payload.simulated);
        setStatus("idle");
        return;
      }

      const error = isChatError(payload) ? payload : null;
      if (error?.code === "RATE_LIMITED") {
        setStatus("rate-limited");
        setStatusMessage(error.error);
      } else if (error?.code === "INVALID_QUESTION") {
        setStatus("invalid-question");
        setStatusMessage(error.error);
      } else {
        setStatus("service-error");
        setStatusMessage(error?.error ?? "We couldn’t reach the chat service. Try again or call us directly.");
      }
      setFailedQuestion(error?.code === "INVALID_QUESTION" ? "" : trimmedQuestion);
      setQuestion(trimmedQuestion);
    } catch {
      setStatus("service-error");
      setStatusMessage("We couldn’t reach the chat service. Try again or call us directly.");
      setFailedQuestion(trimmedQuestion);
      setQuestion(trimmedQuestion);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendQuestion(question);
  }

  return (
    <aside className="faq-chat-widget" data-testid="faq-chat-widget" aria-label="Northwest Bail Bonds help">
      <a
        className="faq-chat-call"
        href={`tel:${PHONE_LINK}`}
        data-testid="link-faq-chat-phone"
        aria-label={`Call Northwest Bail Bonds 24 hours a day at ${PHONE_DISPLAY}`}
      >
        <span className="faq-chat-call-indicator" aria-hidden="true" />
        <span className="faq-chat-call-copy">
          <span>Need a person now?</span>
          <strong>{PHONE_DISPLAY}</strong>
          <small>24 hours · every day</small>
        </span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="faq-chat-phone-icon">
          <path d="M7.2 3.8h2.2l1.1 4.1-1.7 1.6a15 15 0 0 0 5.7 5.7l1.6-1.7 4.1 1.1v2.2c0 1.1-.9 2-2 2A15.4 15.4 0 0 1 5.2 5.8c0-1.1.9-2 2-2Z" />
        </svg>
      </a>

      {enabled && isOpen && (
        <section className="faq-chat-panel" id="faq-chat-panel" role="dialog" aria-modal="false" aria-labelledby="faq-chat-title" data-testid="faq-chat-panel">
          <header className="faq-chat-header">
            <div className="faq-chat-brand-mark" aria-hidden="true">NW</div>
            <div className="faq-chat-heading">
              <p className="faq-chat-kicker">Northwest Bail Bonds</p>
              <h2 id="faq-chat-title">Ask a process question</h2>
            </div>
            <button className="faq-chat-close" type="button" onClick={() => setIsOpen(false)} aria-label="Close chat" data-testid="button-faq-chat-close">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </header>

          <div className="faq-chat-intro" data-testid="text-faq-chat-disclaimer">
            <span className="faq-chat-ai-tag">AI assistant</span>
            <p>General information only—not legal advice or a decision about any case.</p>
            <p>Please don’t share names, booking numbers, or sensitive case details.</p>
            <p>Questions are not saved here. If live chat is enabled, your message is sent to Google Gemini to generate a response.</p>
          </div>

          <div className="faq-chat-messages" ref={messageListRef} aria-live="polite" aria-relevant="additions text" data-testid="list-faq-chat-messages">
            {messages.length === 0 ? (
              <div className="faq-chat-welcome" data-testid="text-faq-chat-welcome">
                <span className="faq-chat-message-label">A clear next step</span>
                <p>{welcomeMessage}</p>
                <p className="faq-chat-suggestion">Try: “What happens after a bond is posted?”</p>
              </div>
            ) : messages.map((message) => (
              <article className={`faq-chat-message faq-chat-message-${message.role}`} key={message.id} data-testid={`message-faq-chat-${message.role}-${message.id}`}>
                <span className="faq-chat-message-label">{message.role === "visitor" ? "You" : "AI assistant"}</span>
                <p>{message.text}</p>
                {message.simulated && <span className="faq-chat-simulated" data-testid={`status-faq-chat-simulated-${message.id}`}>Development response · simulated</span>}
              </article>
            ))}
            {status === "loading" && (
              <div className="faq-chat-loading" role="status" data-testid="status-faq-chat-loading">
                <span className="faq-chat-loading-dots" aria-hidden="true"><i /><i /><i /></span>
                <span>Preparing a clear answer…</span>
              </div>
            )}
            {(status === "service-error" || status === "rate-limited" || status === "invalid-question") && (
              <div className={`faq-chat-error ${status === "rate-limited" ? "is-rate-limited" : ""}`} role="alert" data-testid={status === "rate-limited" ? "status-faq-chat-rate-limited" : "status-faq-chat-error"}>
                <strong>{status === "rate-limited" ? "A short pause" : status === "invalid-question" ? "Please reword this question" : "Chat is unavailable"}</strong>
                <p>{statusMessage}</p>
                {failedQuestion && <button type="button" className="faq-chat-retry" onClick={() => void sendQuestion(failedQuestion)} data-testid="button-faq-chat-retry">Try that question again</button>}
              </div>
            )}
          </div>

          <form className="faq-chat-form" onSubmit={handleSubmit} data-testid="form-faq-chat">
            <label htmlFor="faq-chat-question">Your question</label>
            <div className="faq-chat-compose">
              <textarea
                id="faq-chat-question"
                ref={inputRef}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void sendQuestion(question);
                  }
                }}
                placeholder="Ask about the general process…"
                rows={2}
                maxLength={500}
                disabled={status === "loading"}
                aria-describedby="faq-chat-input-note"
                data-testid="input-faq-chat-question"
              />
              <button type="submit" disabled={!question.trim() || status === "loading"} aria-label="Send question" data-testid="button-faq-chat-send">
                {status === "loading" ? <span className="faq-chat-send-loading" aria-hidden="true" /> : <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>}
              </button>
            </div>
            <p id="faq-chat-input-note">Enter to send · Shift + Enter for a new line</p>
          </form>
          <a className="faq-chat-panel-phone" href={`tel:${PHONE_LINK}`} data-testid="link-faq-chat-panel-phone">
            <span>For urgent help, call 24/7</span>
            <strong>{PHONE_DISPLAY}</strong>
          </a>
        </section>
      )}

      {enabled && (
        <button
          className={`faq-chat-launcher ${isOpen ? "is-open" : ""}`}
          type="button"
          ref={launcherRef}
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-controls="faq-chat-panel"
          aria-label={isOpen ? "Close Northwest Bail Bonds chat" : "Open Northwest Bail Bonds AI chat"}
          data-testid="button-faq-chat-launcher"
        >
          {isOpen
            ? <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>
            : <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5.5h16v11H9l-5 3v-14Z" /><path d="M8 9.5h8M8 13h5" /></svg>}
        </button>
      )}
    </aside>
  );
}
