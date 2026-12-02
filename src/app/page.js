"use client";

import { useEffect, useRef, useState } from "react";

const greeting = {
  role: "assistant",
  content: "Bonjour ! Je suis DAHKA IA. Je peux vous aider en francais et en darija algerienne. Que souhaitez-vous faire ?"
};

export default function Home() {
  const [messages, setMessages] = useState([greeting]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Verification du moteur IA...");
  const [engineReady, setEngineReady] = useState(false);
  const list = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        const ready = response.ok && data.status === "ok" && data.engineConfigured;
        setEngineReady(ready);
        setStatus(ready ? "Moteur IA connecte" : "Moteur IA indisponible");
      })
      .catch(() => setStatus("Diagnostic indisponible"));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [messages]);

  async function send(event) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;

    const next = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.reply !== "string") {
        throw new Error(data.error || "Le service est temporairement indisponible.");
      }
      setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch (error) {
      setMessages([...next, {
        role: "error",
        content: error instanceof Error ? error.message : "Connexion impossible. Reessayez."
      }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <header className="top">
        <div className="brand">DAHKA + AI</div>
        <span className={engineReady ? "pill ready" : "pill"}>{status}</span>
      </header>

      <section className="hero">
        <p className="eyebrow">ASSISTANT INTELLIGENT</p>
        <h1>Votre espace DAHKA IA</h1>
        <p className="muted">Francais et darija algerienne. Posez une question pour commencer.</p>
      </section>

      <section className="chat" ref={list} aria-live="polite" aria-label="Conversation">
        {messages.map((message, index) => (
          <div className={`bubble ${message.role}`} key={index}>
            <span className="speaker">{message.role === "user" ? "Vous" : message.role === "error" ? "Information" : "DAHKA IA"}</span>
            <p>{message.content}</p>
          </div>
        ))}
        {busy && <div className="typing">DAHKA IA prepare une reponse...</div>}
      </section>

      <form className="form" onSubmit={send}>
        <label className="sr-only" htmlFor="message">Votre message</label>
        <textarea
          id="message"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ecrivez votre message..."
          maxLength={4000}
          rows={2}
          disabled={busy}
        />
        <button type="submit" disabled={busy || !input.trim()}>
          {busy ? "..." : "Envoyer"}
        </button>
      </form>
      <footer className="foot">Ne partagez pas de mots de passe ni de donnees bancaires.</footer>
    </main>
  );
}