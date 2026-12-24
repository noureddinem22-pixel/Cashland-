"use client";

import { useMemo, useState } from "react";
import { trackEvent } from "../../lib/analytics-client.js";
import {
  buildServiceQuoteSummary,
  normalizeQuoteCurrency,
  normalizeQuoteTimeline,
  SERVICE_QUOTE_CURRENCIES,
  SERVICE_QUOTE_TIMELINES,
  validateServiceQuoteInput,
} from "../../lib/services/quote-summary.js";
import ManualOrderCta from "../manual-order-cta.js";

async function copyText(text) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below when Clipboard API is unavailable.
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

export default function ServiceLeadForm({
  offers,
  messages,
  contact,
  defaultOffer = "",
  defaultCurrency = "eur",
  defaultMode = "",
  modeLabel = "",
  locale = "fr",
  webhookConfigured = false,
  salesEmail = "",
  whatsapp = "",
}) {
  const initialOffer =
    offers.find((item) => item.id === defaultOffer)?.id ||
    offers[0]?.id ||
    "diagnostic";
  const initialCurrency = normalizeQuoteCurrency(defaultCurrency);

  const [offerId, setOfferId] = useState(initialOffer);
  const [currency, setCurrency] = useState(initialCurrency);
  const [timeline, setTimeline] = useState("flexible");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");

  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState([]);
  const [summary, setSummary] = useState(null);
  const [savedReference, setSavedReference] = useState("");
  const [copiedSummary, setCopiedSummary] = useState(false);

  const selectedOffer = useMemo(
    () => offers.find((item) => item.id === offerId) || offers[0],
    [offers, offerId],
  );

  function buildCurrentSummary(values, leadReference = "") {
    const offerObj =
      offers.find((item) => item.id === values.offer) || selectedOffer;
    const priceByCurrency =
      offerObj?.prices?.[values.currency] || offerObj?.price || "";
    const timelineLabel =
      messages.timelines?.[values.timeline] || values.timeline || "";
    return buildServiceQuoteSummary({
      offerName: offerObj?.name || values.offer,
      offerPrice: priceByCurrency,
      cadence: offerObj?.cadence || "",
      currency: values.currency,
      name: values.name,
      email: values.email,
      phone: values.phone,
      company: values.company,
      timelineLabel,
      modeLabel,
      leadReference,
      message: values.message,
      locale,
    });
  }

  async function onCopySummary() {
    if (!summary?.body) return;
    await copyText(summary.body);
    setCopiedSummary(true);
    trackEvent("service_quote_summary_copied", {
      offer: offerId,
      currency,
      locale,
    });
    setTimeout(() => setCopiedSummary(false), 2500);
  }

  async function submit(event) {
    event.preventDefault();
    if (state === "sending") return;

    const checked = validateServiceQuoteInput({
      name,
      email,
      phone,
      company,
      offer: offerId,
      currency,
      timeline,
      mode: defaultMode,
      message,
      consent,
    });

    if (!checked.ok) {
      setFieldErrors(checked.errors);
      setError(messages.invalidDetail || messages.invalid);
      setState("idle");
      return;
    }

    setFieldErrors([]);
    setError("");
    setSavedReference("");
    const prepared = buildCurrentSummary(checked.values);
    setSummary(prepared);

    if (!webhookConfigured) {
      setState("prepared");
      trackEvent("lead_prepared_fail_closed", {
        plan: "service",
        offer: checked.values.offer,
        currency: checked.values.currency,
      });
      return;
    }

    setState("sending");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          plan: "service",
          offer: checked.values.offer,
          currency: checked.values.currency,
          timeline: normalizeQuoteTimeline(checked.values.timeline),
          locale,
          mode: checked.values.mode,
          name: checked.values.name,
          email: checked.values.email,
          phone: checked.values.phone,
          company: checked.values.company,
          message: checked.values.message,
          consent: checked.values.consent,
          website,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 429 || data?.code === "LEAD_RATE_LIMITED") {
          setError(messages.rateLimited);
          setState("prepared");
        } else if (data?.code === "LEADS_NOT_CONFIGURED") {
          setState("prepared");
        } else if (data?.code === "INVALID_LEAD") {
          setFieldErrors(Array.isArray(data.fields) ? data.fields : []);
          setError(messages.invalidDetail || messages.invalid);
          setState("idle");
        } else {
          setError(messages.error);
          setState("prepared");
        }
        trackEvent("lead_failed", {
          plan: "service",
          code: data?.code || `HTTP_${response.status}`,
        });
        return;
      }

      setState("sent");
      const ref =
        typeof data?.reference === "string" && data.reference.trim()
          ? data.reference.trim()
          : "";
      if (ref) {
        setSavedReference(ref);
        setSummary(buildCurrentSummary(checked.values, ref));
      }
      trackEvent("lead_submitted", {
        plan: "service",
        offer: checked.values.offer,
        currency: checked.values.currency,
        stored: Boolean(data?.stored),
      });
    } catch {
      setError(messages.error);
      setState("prepared");
      trackEvent("lead_failed", { plan: "service", code: "NETWORK" });
    }
  }

  const directSubject = summary?.subject || contact.defaultSubject;
  const directBody = summary?.body || contact.defaultBody;
  const hasDirectEmail = Boolean(salesEmail);
  const hasFieldError = (field) => fieldErrors.includes(field);

  return (
    <div className="quote-panel">
      {!webhookConfigured ? (
        <p className="banner banner-warning" role="status">
          {messages.failClosedNotice}
        </p>
      ) : null}

      {state === "sent" ? (
        <div className="banner banner-success" role="status">
          {savedReference && messages.successStored
            ? messages.successStored.replace("{reference}", savedReference)
            : messages.success}
          {savedReference ? (
            <div className="quote-reference">
              <span>{messages.referenceLabel}: </span>
              <code>{savedReference}</code>
            </div>
          ) : null}
        </div>
      ) : null}

      {state === "prepared" ? (
        <div className="banner banner-warning" role="status">
          {messages.preparedNotice}
        </div>
      ) : null}

      <form className="lead quote-form" onSubmit={submit} noValidate>
        <p className="muted">{messages.intro}</p>
        {defaultMode && modeLabel ? (
          <p className="quote-mode-tag">
            {(messages.modeContext || "{mode}").replace("{mode}", modeLabel)}
          </p>
        ) : null}

        <div className="quote-grid">
          <label>
            {messages.offer}
            <select
              name="offer"
              value={offerId}
              onChange={(event) => setOfferId(event.target.value)}
              aria-invalid={hasFieldError("offer")}
            >
              {offers.map((offer) => (
                <option key={offer.id} value={offer.id}>
                  {offer.name} — {offer.prices?.[currency] || offer.price}{" "}
                  {offer.cadence}
                </option>
              ))}
            </select>
          </label>

          <label>
            {messages.currency}
            <select
              name="currency"
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              aria-invalid={hasFieldError("currency")}
            >
              {SERVICE_QUOTE_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code.toUpperCase()}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="quote-grid">
          <label>
            {messages.name}
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={hasFieldError("name")}
            />
          </label>

          <label>
            {messages.email}
            <input
              name="email"
              type="email"
              required
              maxLength={160}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={hasFieldError("email")}
            />
          </label>
        </div>

        <div className="quote-grid">
          <label>
            {messages.phone}
            <input
              name="phone"
              type="tel"
              maxLength={32}
              autoComplete="tel"
              placeholder={messages.phonePlaceholder}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              aria-invalid={hasFieldError("phone")}
            />
          </label>

          <label>
            {messages.company}
            <input
              name="company"
              maxLength={120}
              autoComplete="organization"
              placeholder={messages.companyPlaceholder}
              value={company}
              onChange={(event) => setCompany(event.target.value)}
            />
          </label>
        </div>

        <div className="quote-grid">
          <label>
            {messages.timeline}
            <select
              name="timeline"
              value={timeline}
              onChange={(event) => setTimeline(event.target.value)}
              aria-invalid={hasFieldError("timeline")}
            >
              {SERVICE_QUOTE_TIMELINES.map((code) => (
                <option key={code} value={code}>
                  {messages.timelines?.[code] || code}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label>
          {messages.message}
          <textarea
            name="message"
            rows={4}
            required
            minLength={10}
            maxLength={2000}
            placeholder={messages.messagePlaceholder}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            aria-invalid={hasFieldError("message")}
          />
        </label>

        <label className="lead-consent">
          <input
            name="consent"
            type="checkbox"
            required
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            aria-invalid={hasFieldError("consent")}
          />
          <span>{messages.consent}</span>
        </label>

        <input
          className="lead-honeypot"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />

        <p className="muted">{messages.privacy}</p>

        {error ? (
          <p className="notice" role="alert">
            {error}
          </p>
        ) : null}

        <div className="lead-actions">
          <button
            type="submit"
            className="plan-cta"
            disabled={state === "sending"}
          >
            {state === "sending"
              ? messages.submitting
              : webhookConfigured
                ? messages.submit
                : messages.prepareSubmit}
          </button>
          {summary ? (
            <button
              type="button"
              className="plan-cta secondary"
              onClick={onCopySummary}
            >
              {copiedSummary ? messages.copiedSummary : messages.copySummary}
            </button>
          ) : null}
        </div>
      </form>

      {summary ? (
        <div className="quote-summary" aria-live="polite">
          <h3>{messages.summaryTitle}</h3>
          <pre>{summary.body}</pre>
        </div>
      ) : null}

      <div className="quote-direct">
        <p className="lead-title">{messages.directTitle}</p>
        {hasDirectEmail ? (
          <div className="lead-actions">
            <ManualOrderCta
              mailto={`mailto:${salesEmail}?subject=${encodeURIComponent(
                directSubject,
              )}&body=${encodeURIComponent(directBody)}`}
              email={salesEmail}
              subject={directSubject}
              body={directBody}
              label={contact.contactCta}
              gmailLabel={contact.openInGmail}
              whatsapp={whatsapp}
              whatsappLabel={contact.openInWhatsApp}
              copyLabel={contact.copyOrder}
              copiedLabel={contact.copiedOrder}
              help={contact.contactHelp.replace("{email}", salesEmail)}
              source="services"
              currency={currency}
            />
          </div>
        ) : (
          <p className="notice">{contact.pending}</p>
        )}
      </div>
    </div>
  );
}
