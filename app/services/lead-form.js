"use client";

import { useState } from "react";
import { trackEvent } from "../../lib/analytics-client.js";

export default function ServiceLeadForm({ offers, messages }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (state === "sending") return;
    const form = new FormData(event.currentTarget);
    const offer = form.get("offer");
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          plan: "service",
          offer,
          name: form.get("name"),
          email: form.get("email"),
          message: form.get("message"),
          consent: form.get("consent") === "on",
          website: form.get("website"),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data?.code === "INVALID_LEAD" ? messages.invalid : messages.error);
        setState("idle");
        trackEvent("lead_failed", { plan: "service", code: data?.code || "UNKNOWN" });
        return;
      }
      setState("sent");
      trackEvent("lead_submitted", { plan: "service", offer });
    } catch {
      setError(messages.error);
      setState("idle");
      trackEvent("lead_failed", { plan: "service", code: "NETWORK" });
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="plan-cta"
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
      <label>
        {messages.offer}
        <select name="offer" defaultValue={offers[0]?.id}>
          {offers.map((offer) => (
            <option key={offer.id} value={offer.id}>
              {offer.name}
            </option>
          ))}
        </select>
      </label>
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
