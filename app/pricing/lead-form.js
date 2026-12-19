"use client";

import { useState } from "react";
import { trackEvent } from "../../lib/analytics-client.js";

const TEAM_SIZES = ["1-5", "6-20", "21-50", "51-200", "200+"];

export default function LeadForm({ plan, messages, currency, country }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const isOrder = plan === "pro";

  async function submit(event) {
    event.preventDefault();
    if (state === "sending") return;
    const form = new FormData(event.currentTarget);
    const interval = isOrder ? form.get("interval") : "";
    const payload = {
      plan,
      interval: isOrder ? interval : undefined,
      currency: currency || undefined,
      country: country || undefined,
      name: form.get("name"),
      email: form.get("email"),
      company: form.get("company"),
      teamSize: form.get("teamSize"),
      message: form.get("message"),
      consent: form.get("consent") === "on",
      website: form.get("website"),
    };
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data?.code === "INVALID_LEAD" ? messages.invalid : messages.error);
        setState("idle");
        trackEvent("lead_failed", { plan, code: data?.code || "UNKNOWN" });
        return;
      }
      setState("sent");
      trackEvent("lead_submitted", {
        plan,
        interval,
        ...(currency ? { currency } : {}),
      });
    } catch {
      setError(messages.error);
      setState("idle");
      trackEvent("lead_failed", { plan, code: "NETWORK" });
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className={isOrder ? "plan-cta" : "plan-cta secondary"}
        onClick={() => setOpen(true)}
      >
        {messages.title}
      </button>
    );
  }

  if (state === "sent") {
    return (
      <div className="lead" role="status">
        <p className="lead-success">{messages.success}</p>
        <button
          type="button"
          className="plan-cta secondary"
          onClick={() => setOpen(false)}
        >
          {messages.close}
        </button>
      </div>
    );
  }

  return (
    <form className="lead" onSubmit={submit}>
      <p className="lead-title">{messages.title}</p>
      <p className="muted">{messages.intro}</p>
      <label>
        {messages.name}
        <input name="name" required maxLength={80} autoComplete="name" />
      </label>
      <label>
        {messages.email}
        <input
          name="email"
          type="email"
          required
          maxLength={160}
          autoComplete="email"
        />
      </label>
      {isOrder ? (
        <label>
          {messages.interval}
          <select name="interval" defaultValue="yearly">
            <option value="monthly">{messages.monthly}</option>
            <option value="yearly">{messages.yearly}</option>
          </select>
        </label>
      ) : (
        <>
          <label>
            {messages.company} <span className="muted">({messages.optional})</span>
            <input name="company" maxLength={120} autoComplete="organization" />
          </label>
          <label>
            {messages.teamSize} <span className="muted">({messages.optional})</span>
            <select name="teamSize" defaultValue="">
              <option value="">—</option>
              {TEAM_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <label>
        {messages.message}
        <textarea
          name="message"
          rows={3}
          maxLength={2000}
          placeholder={messages.messagePlaceholder}
        />
      </label>
      <label className="lead-consent">
        <input name="consent" type="checkbox" required />
        {messages.consent}
      </label>
      <input
        className="lead-honeypot"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      <p className="muted">{messages.privacy}</p>
      {error ? (
        <p className="notice" role="alert">
          {error}
        </p>
      ) : null}
      <div className="lead-actions">
        <button type="submit" className="plan-cta" disabled={state === "sending"}>
          {state === "sending" ? messages.submitting : messages.submit}
        </button>
        <button
          type="button"
          className="plan-cta secondary"
          onClick={() => setOpen(false)}
        >
          {messages.close}
        </button>
      </div>
    </form>
  );
}
