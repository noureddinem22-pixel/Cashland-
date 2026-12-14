"use client";

import { useEffect, useRef, useState } from "react";
import { buildChatHistory } from "../lib/chat-history.js";

const GREETING = {
  role: "assistant",
  content:
    "Bonjour ! Je suis DAHKA IA. Je peux vous aider en français et en darija algérienne. Que souhaitez-vous faire ?",
};
const REQUEST_TIMEOUT_MS = 30000;

export default function Chat({ showLegal = false }) {
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Vérification du moteur IA…");
  const [readiness, setReadiness] = useState("pending");
  const listRef = useRef(null);
  const formRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { cache: "no-store", signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (data.ready === true) {
          setReadiness("ready");
          setStatus("Moteur IA connecté");
        } else if (data.status === "degraded") {
          setReadiness("degraded");
          setStatus("Moteur IA dégradé");
        } else {
          setReadiness("down");
          setStatus("Moteur IA indisponible");
        }
      })
      .catch((error) => {
        if (error?.name === "AbortError") return;
        setReadiness("unknown");
        setStatus("Diagnostic indisponible");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/billing/status", {
      cache: "no-store",
      signal: controller.signal,
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  async function send(event) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;

    const pending = { role: "user", content: text };
    const history = buildChatHistory(messages, pending);
    setMessages((current) => [...current, pending]);
    setInput("");
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.reply !== "string") {
        throw new Error(data.error || "Le service est temporairement indisponible.");
      }
      setMessages((current) => [...current, { role: "assistant", content: data.reply }]);
    } catch (error) {
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      setMessages((current) => [
        ...current,
        {
          role: "error",
          content: timedOut
            ? "Le moteur IA met trop de temps à répondre. Réessayez."
            : error instanceof Error
              ? error.message
              : "Connexion impossible. Réessayez.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function onKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  const pillClass =
    readiness === "ready"
      ? "pill ready"
      : readiness === "degraded"
        ? "pill warn"
        : "pill";

  return (
    <main className="shell">
      <header className="top">
        <div className="brand">DAHKA + AI</div>
        <span className={pillClass} role="status">
          {status}
        </span>
      </header>
      <section className="hero">
        <p className="eyebrow">ASSISTANT INTELLIGENT</p>
        <h1>Votre espace DAHKA IA</h1>
        <p className="muted">
          Français et darija algérienne. Posez une question pour commencer.
        </p>
      </section>
      <section
        className="chat"
        ref={listRef}
        aria-live="polite"
        aria-busy={busy}
        aria-label="Conversation"
      >
        {messages.map((message, index) => (
          <div className={`bubble ${message.role}`} key={index}>
            <span className="speaker">
              {message.role === "user"
                ? "Vous"
                : message.role === "error"
                  ? "Information"
                  : "DAHKA IA"}
            </span>
            <p>{message.content}</p>
          </div>
        ))}
        {busy && <div className="typing">DAHKA IA prépare une réponse…</div>}
      </section>
      <form className="form" ref={formRef} onSubmit={send}>
        <label className="sr-only" htmlFor="message">
          Votre message
        </label>
        <textarea
          id="message"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Écrivez votre message…"
          maxLength={4000}
          rows={2}
          disabled={busy}
          autoFocus
        />
        <button type="submit" disabled={busy || !input.trim()}>
          {busy ? "…" : "Envoyer"}
        </button>
      </form>
      <footer className="foot">
        Entrée pour envoyer, Maj + Entrée pour un saut de ligne. Ne partagez pas de mots
        de passe ni de données bancaires.{" "}
        <a className="foot-link" href="/pricing">
          Tarifs
        </a>{" "}
        <a className="foot-link" href="/organigramme">
          Organigramme
        </a>
        {showLegal ? (
          <>
            {" "}
            <a className="foot-link" href="/mentions-legales">
              Mentions légales
            </a>{" "}
            <a className="foot-link" href="/cgv">
              CGV
            </a>{" "}
            <a className="foot-link" href="/confidentialite">
              Confidentialité
            </a>{" "}
            <a className="foot-link" href="/contact">
              Contact
            </a>
          </>
        ) : null}
      </footer>
    </main>
  );
}
