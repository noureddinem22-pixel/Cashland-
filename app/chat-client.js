"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "../lib/analytics-client.js";
import { buildChatHistory } from "../lib/chat-history.js";
import {
  buildModeQuoteHref,
  CHAT_MODES,
  DEFAULT_CHAT_MODE,
} from "../lib/chat-modes.js";
import LocaleSwitcher from "./locale-switcher.js";
import { useI18n } from "./locale-provider.js";

const REQUEST_TIMEOUT_MS = 30000;

export default function Chat({ showLegal = false, showCatalog = false }) {
  const { messages: t, locale } = useI18n();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState(DEFAULT_CHAT_MODE);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("checking");
  const [readiness, setReadiness] = useState("pending");
  const [plan, setPlan] = useState("unknown");
  const [nudgeDismissed, setNudgeDismissed] = useState(false);
  const listRef = useRef(null);
  const formRef = useRef(null);
  const inputRef = useRef(null);

  const greeting = { role: "assistant", content: t.chat.greeting };
  const conversation = [greeting, ...messages];
  const userTurns = messages.filter((message) => message.role === "user").length;
  const showProNudge = plan === "free" && userTurns >= 3 && !nudgeDismissed;
  const activeModeCopy = t.chatModes.items[mode] || t.chatModes.items.general;
  const modeQuoteHref = buildModeQuoteHref(mode, locale);

  useEffect(() => {
    trackEvent("landing_view", { page: "home", locale });
  }, [locale]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { cache: "no-store", signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (data.ready === true) {
          setReadiness("ready");
          setStatus("ready");
        } else if (data.status === "degraded") {
          setReadiness("degraded");
          setStatus("degraded");
        } else {
          setReadiness("down");
          setStatus("down");
        }
      })
      .catch((error) => {
        if (error?.name === "AbortError") return;
        setReadiness("unknown");
        setStatus("unknown");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (showProNudge) {
      trackEvent("upgrade_nudge_shown", { page: "home", locale });
    }
  }, [showProNudge, locale]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/billing/status", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => response.json())
      .then((data) => {
        if (typeof data?.plan === "string") setPlan(data.plan);
      })
      .catch(() => {});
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
    const history = buildChatHistory(conversation, pending);
    setMessages((current) => [...current, pending]);
    setInput("");
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history, mode, locale }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.reply !== "string") {
        if (data?.code === "QUOTA_EXCEEDED" || data?.code === "PRO_QUOTA_EXCEEDED") {
          const plan = data.code === "QUOTA_EXCEEDED" ? "free" : "pro";
          trackEvent("quota_reached", { plan, limit: data?.limit });
          const quotaError = new Error(data.code);
          quotaError.chatCode = plan === "free" ? "quota" : "proQuota";
          throw quotaError;
        }
        if (data?.code === "UPSTREAM_RATE_LIMIT") {
          // The Worker limiter is the hard cap when Upstash is not configured,
          // so this event measures demand the plan cannot absorb yet.
          trackEvent("limit_reached", { source: "worker" });
        }
        throw new Error(t.errors.unavailable);
      }
      setMessages((current) => [...current, { role: "assistant", content: data.reply }]);
    } catch (error) {
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      const code = timedOut
        ? "timeout"
        : error?.chatCode ||
          (error instanceof Error ? "unavailable" : "network");
      setMessages((current) => [
        ...current,
        {
          role: "error",
          code,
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

  function selectMode(nextMode) {
    setMode(nextMode);
    trackEvent("chat_mode_selected", { mode: nextMode, locale });
  }

  function applyQuickPrompt(promptText, index) {
    if (busy) return;
    setInput(promptText);
    trackEvent("chat_quick_prompt_used", { mode, index, locale });
    inputRef.current?.focus();
  }

  const pillClass =
    readiness === "ready"
      ? "pill ready"
      : readiness === "degraded"
        ? "pill warn"
        : "pill";

  return (
    <main id="contenu" tabIndex={-1} className="shell">
      <header className="top">
        <div className="brand">{t.brand}</div>
        <div className="top-actions">
          <LocaleSwitcher />
          <span className={pillClass} role="status">
            {t.status[status]}
          </span>
        </div>
      </header>
      <section className="hero">
        <p className="eyebrow">{t.hero.eyebrow}</p>
        <h1>{t.hero.title}</h1>
        <p className="muted">{t.hero.subtitle}</p>
        {t.hero.notice ? <p className="notice">{t.hero.notice}</p> : null}
        <a
          className="plan-cta secondary hero-cta"
          href="/pricing#pro"
          onClick={() => trackEvent("upgrade_clicked", { from: "home_hero" })}
        >
          {t.hero.proCta}
        </a>
      </section>
      <section className="chat-modes" aria-label={t.chatModes.label}>
        <div className="chat-mode-tabs" role="group" aria-label={t.chatModes.label}>
          {CHAT_MODES.map((modeId) => {
            const item = t.chatModes.items[modeId];
            const active = mode === modeId;
            return (
              <button
                key={modeId}
                type="button"
                className={active ? "mode-tab active" : "mode-tab"}
                aria-pressed={active}
                disabled={busy}
                onClick={() => selectMode(modeId)}
              >
                <span>{item.label}</span>
                <span className="mode-badge">{item.badge}</span>
              </button>
            );
          })}
        </div>
        <p className="mode-description">{activeModeCopy.description}</p>
        <div
          className="chat-quick-prompts"
          role="group"
          aria-label={t.chatModes.quickPromptsLabel}
        >
          {activeModeCopy.prompts.map((promptText, index) => (
            <button
              key={`${mode}-${index}`}
              type="button"
              className="quick-prompt"
              disabled={busy}
              onClick={() => applyQuickPrompt(promptText, index)}
            >
              {promptText}
            </button>
          ))}
        </div>
        {modeQuoteHref ? (
          <div className="mode-quote-bar">
            <span className="mode-quote-hint">{t.chatModes.quoteCtaHint}</span>
            <a
              className="plan-cta secondary mode-quote-cta"
              href={modeQuoteHref}
              onClick={() =>
                trackEvent("mode_quote_cta_clicked", { mode, locale })
              }
            >
              {t.chatModes.quoteCtaLabel}
            </a>
          </div>
        ) : null}
      </section>
      <section
        className="chat"
        ref={listRef}
        aria-live="polite"
        aria-busy={busy}
        aria-label={t.chat.label}
      >
        {conversation.map((message, index) => (
          <div className={`bubble ${message.role}`} key={index}>
            <span className="speaker">
              {message.role === "user"
                ? t.speaker.you
                : message.role === "error"
                  ? t.speaker.info
                  : t.speaker.assistant}
            </span>
            <p>{message.content ?? t.errors[message.code] ?? t.errors.network}</p>
            {message.code === "quota" || message.code === "proQuota" ? (
              <a
                className="bubble-cta"
                href="/pricing#pro"
                onClick={() =>
                  trackEvent("upgrade_clicked", { from: message.code })
                }
              >
                {t.errors.upgrade}
              </a>
            ) : null}
          </div>
        ))}
        {busy && <div className="typing">{t.chat.typing}</div>}
      </section>
      {showProNudge ? (
        <aside className="pro-nudge" role="status">
          <span>{t.chat.proNudge}</span>
          <a
            className="bubble-cta"
            href="/pricing#pro"
            onClick={() => trackEvent("upgrade_clicked", { from: "chat_nudge" })}
          >
            {t.errors.upgrade}
          </a>
          <button
            type="button"
            aria-label={t.chat.dismiss}
            onClick={() => setNudgeDismissed(true)}
          >
            ×
          </button>
        </aside>
      ) : null}
      <form className="form" ref={formRef} onSubmit={send}>
        <label className="sr-only" htmlFor="message">
          {t.form.label}
        </label>
        <textarea
          id="message"
          ref={inputRef}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={activeModeCopy.placeholder || t.form.placeholder}
          maxLength={4000}
          rows={2}
          disabled={busy}
          autoFocus
        />
        <button type="submit" disabled={busy || !input.trim()}>
          {busy ? "…" : t.form.send}
        </button>
      </form>
      <footer className="foot">
        {t.footer.hint}{" "}
        <a className="foot-link" href="/pricing">
          {t.footer.pricing}
        </a>{" "}
        <a className="foot-link" href="/services">
          {t.footer.services}
        </a>{" "}
        {showCatalog ? (
          <>
            <a className="foot-link" href="/produits">
              {t.footer.products}
            </a>{" "}
          </>
        ) : null}
        <a className="foot-link" href="/organigramme">
          {t.footer.org}
        </a>{" "}
        <Link className="foot-link" href="/apps">
          {t.footer.apps}
        </Link>{" "}
        <a className="foot-link" href="/transparence-affiliation">
          {t.footer.affiliate}
        </a>{" "}
        <span className="foot-guides">
          {t.footer.guides}:{" "}
          <a className="foot-link" href="/assistant-darija">
            {t.footer.guideDarija}
          </a>{" · "}
          <a className="foot-link" href="/chatbot-francais">
            {t.footer.guideFrench}
          </a>{" · "}
          <a className="foot-link" href="/chatbot-entreprise">
            {t.footer.guideBusiness}
          </a>{" · "}
          <a className="foot-link" href="/alternative-chatgpt">
            {t.footer.guideAlternative}
          </a>
        </span>
        {showLegal ? (
          <>
            {" "}
            <a className="foot-link" href="/mentions-legales">
              {t.footer.legal}
            </a>{" "}
            <a className="foot-link" href="/cgv">
              {t.footer.terms}
            </a>{" "}
            <a className="foot-link" href="/confidentialite">
              {t.footer.privacy}
            </a>{" "}
            <a className="foot-link" href="/contact">
              {t.footer.contact}
            </a>
          </>
        ) : null}
      </footer>
    </main>
  );
}
