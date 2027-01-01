"use client";

import { useEffect, useMemo, useSyncExternalStore, useState } from "react";
import Link from "next/link";
import { analyzeReviews, getReviewPulseCopy } from "../../lib/reviewpulse/engine.js";

const STORAGE_BIZ = "rp:biz";
const STORAGE_IN = "rp:in";

const subscribeNoop = () => () => {};

function readStorage(key) {
  try {
    return window.localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

export default function ReviewPulseClient({ locale = "fr" }) {
  const copy = useMemo(() => getReviewPulseCopy(locale), [locale]);
  const [businessName, setBusinessName] = useState("");
  const [rawInput, setRawInput] = useState("");
  const [filter, setFilter] = useState("all");
  const [customReplies, setCustomReplies] = useState({});
  const [copiedId, setCopiedId] = useState("");
  const [seeded, setSeeded] = useState(false);

  // localStorage is an external system. Reading it through a store keeps the
  // server render (null) and the first client render identical, then delivers
  // the saved values, so no effect has to copy them into state.
  const savedBiz = useSyncExternalStore(
    subscribeNoop,
    () => readStorage(STORAGE_BIZ),
    () => null,
  );
  const savedIn = useSyncExternalStore(
    subscribeNoop,
    () => readStorage(STORAGE_IN),
    () => null,
  );
  const hydrated = savedBiz !== null && savedIn !== null;

  if (!seeded && hydrated) {
    setSeeded(true);
    if (savedBiz) setBusinessName(savedBiz);
    if (savedIn) setRawInput(savedIn);
  }

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_BIZ, businessName);
      window.localStorage.setItem(STORAGE_IN, rawInput);
    } catch {
      // ignore storage errors
    }
  }, [businessName, rawInput, hydrated]);

  const result = useMemo(
    () => analyzeReviews({ rawInput, businessName, locale }),
    [rawInput, businessName, locale],
  );

  const visibleItems = useMemo(
    () => result.items.filter((item) => filter === "all" || item.sentiment === filter),
    [result.items, filter],
  );

  const maxThemeCount = result.themes.length
    ? Math.max(1, ...result.themes.map((t) => t.count))
    : 1;

  function handleLoadDemo() {
    setRawInput(copy.demoReviews.join("\n"));
    if (!businessName.trim()) {
      setBusinessName(copy.demoBiz);
    }
    setCustomReplies({});
    setFilter("all");
  }

  function handleClear() {
    setRawInput("");
    setCustomReplies({});
    setFilter("all");
  }

  async function handleCopy(itemId, text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement("textarea");
        area.value = text;
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      setCopiedId(itemId);
      setTimeout(() => {
        setCopiedId((current) => (current === itemId ? "" : current));
      }, 1800);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div className="rp-wrap">
      <svg
        className="rp-pulse"
        viewBox="0 0 600 50"
        preserveAspectRatio="none"
        role="img"
        aria-label={copy.pulseAria}
      >
        <polyline points={result.pulsePoints} />
      </svg>

      <section className="rp-panel" aria-label={copy.inputLabel}>
        <label className="rp-label" htmlFor="rp-biz">
          {copy.bizLabel}
        </label>
        <input
          id="rp-biz"
          className="rp-input"
          value={businessName}
          onChange={(e) => {
            setBusinessName(e.target.value);
            setCustomReplies({});
          }}
          placeholder={copy.bizPlaceholder}
          autoComplete="off"
        />

        <label className="rp-label rp-label-spaced" htmlFor="rp-in">
          {copy.inputLabel}
        </label>
        <textarea
          id="rp-in"
          className="rp-textarea"
          rows={7}
          value={rawInput}
          onChange={(e) => {
            setRawInput(e.target.value);
            setCustomReplies({});
            setFilter("all");
          }}
          placeholder={copy.inputPlaceholder}
        />

        <div className="rp-actions">
          <button type="button" className="plan-cta" onClick={() => setFilter("all")}>
            {copy.analyzeBtn}
          </button>
          <button type="button" className="plan-cta secondary" onClick={handleLoadDemo}>
            {copy.demoBtn}
          </button>
          <button type="button" className="plan-cta secondary" onClick={handleClear}>
            {copy.clearBtn}
          </button>
        </div>
        <p className="rp-hint">{copy.privacyHint}</p>
        <p className="rp-hint">{copy.demoDisclaimer}</p>
      </section>

      {result.total === 0 ? (
        <section className="rp-panel" role="status" aria-live="polite">
          <strong>{copy.emptyTitle}</strong>
          <p className="rp-hint">{copy.emptyHint}</p>
        </section>
      ) : (
        <section aria-live="polite">
          <div className="rp-tiles">
            <div className="rp-tile">
              <strong>{result.averageRating}</strong>
              <span>{copy.avgLabel}</span>
            </div>
            <div className="rp-tile">
              <strong>{result.positivePct} %</strong>
              <span>{copy.posLabel}</span>
            </div>
            <div className="rp-tile">
              <strong>{result.counts.neg}</strong>
              <span>{copy.negLabel}</span>
            </div>
          </div>

          <div className="rp-panel">
            <strong>{copy.themesTitle}</strong>
            {result.themes.length === 0 ? (
              <p className="rp-hint">{copy.noTheme}</p>
            ) : (
              <div className="rp-bars">
                {result.themes.map((theme) => (
                  <div className="rp-bar" key={theme.id}>
                    <span>{copy.themes[theme.id] || theme.id}</span>
                    <div className="rp-bar-track">
                      <span
                        className="rp-bar-fill"
                        style={{
                          width: `${Math.round((theme.count / maxThemeCount) * 100)}%`,
                        }}
                      />
                    </div>
                    <span>{theme.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rp-tabs" role="group" aria-label={copy.themesTitle}>
            {[
              ["all", `${copy.tabs.all} (${result.total})`],
              ["pos", `${copy.tabs.pos} (${result.counts.pos})`],
              ["neu", `${copy.tabs.neu} (${result.counts.neu})`],
              ["neg", `${copy.tabs.neg} (${result.counts.neg})`],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`rp-tab${filter === key ? " active" : ""}`}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {visibleItems.length === 0 ? (
            <p className="rp-hint">{copy.noReviewInFilter}</p>
          ) : (
            <div className="rp-list">
              {visibleItems.map((item) => {
                const replyValue =
                  customReplies[item.id] !== undefined
                    ? customReplies[item.id]
                    : item.reply;
                return (
                  <article key={item.id} className={`rp-card rp-card-${item.sentiment}`}>
                    <div className="rp-card-top">
                      <span className={`rp-badge rp-badge-${item.sentiment}`}>
                        {copy.sentiments[item.sentiment]}
                      </span>
                      {item.rating !== null ? (
                        <span
                          className="rp-stars"
                          aria-label={copy.ratingAria(item.rating)}
                        >
                          {"★".repeat(item.rating)}
                          {"☆".repeat(5 - item.rating)}
                        </span>
                      ) : null}
                      {item.themes.map((themeId) => (
                        <span className="rp-chip" key={themeId}>
                          {copy.themes[themeId] || themeId}
                        </span>
                      ))}
                    </div>
                    <p className="rp-review-text">{item.text}</p>
                    <label className="rp-label" htmlFor={`reply-${item.id}`}>
                      {copy.replyLabel}
                    </label>
                    <textarea
                      id={`reply-${item.id}`}
                      className="rp-textarea"
                      rows={3}
                      value={replyValue}
                      onChange={(e) =>
                        setCustomReplies((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                    />
                    <div className="rp-actions">
                      <button
                        type="button"
                        className="plan-cta secondary"
                        onClick={() => handleCopy(item.id, replyValue)}
                      >
                        {copiedId === item.id ? copy.copiedBtn : copy.copyBtn}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="rp-panel" aria-labelledby="rp-plans-title">
        <h2 id="rp-plans-title">{copy.plansTitle}</h2>
        <div className="rp-plans">
          <div className="rp-plan">
            <h3>{copy.freePlanTitle}</h3>
            <p className="rp-hint">{copy.freePlanDetail}</p>
          </div>
          <div className="rp-plan">
            <h3>{copy.proPlanTitle}</h3>
            <p className="rp-hint">{copy.proPlanDetail}</p>
            <div className="rp-actions">
              <Link
                className="plan-cta"
                href="/services?offer=automation&currency=eur#devis"
              >
                {copy.proCta}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
