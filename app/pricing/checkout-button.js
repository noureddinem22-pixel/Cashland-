"use client";

import { useState } from "react";
import { trackEvent } from "../../lib/analytics-client.js";
import { checkoutErrorMessage } from "../../lib/billing/messages.js";
import { LEGAL_CONSENT_VERSION } from "../../lib/legal/consent.js";

export default function CheckoutButton({
  interval,
  plan = "pro",
  amount,
  currency,
  country,
  children,
  secondary = false,
  messages,
  consentAccepted = false,
  onMissingConsent,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const unavailable = checkoutErrorMessage(messages, "");

  async function start() {
    if (!consentAccepted) {
      if (typeof onMissingConsent === "function") {
        onMissingConsent();
      } else {
        setError(checkoutErrorMessage(messages, "WITHDRAWAL_WAIVER_REQUIRED"));
      }
      return;
    }

    setBusy(true);
    setError("");
    trackEvent("checkout_started", {
      interval,
      plan,
      currency,
      country,
      amount,
    });
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          interval,
          plan,
          withdrawalWaiverAccepted: true,
          termsAccepted: true,
          legalConsentVersion: LEGAL_CONSENT_VERSION,
          ...(currency ? { currency } : {}),
          ...(country ? { country } : {}),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.url !== "string") {
        trackEvent("checkout_failed", {
          interval,
          plan,
          currency,
          code: data?.code || "CHECKOUT_FAILED",
        });
        setError(checkoutErrorMessage(messages, data?.code));
        setBusy(false);
        return;
      }
      window.location.assign(data.url);
    } catch {
      trackEvent("checkout_failed", {
        interval,
        plan,
        currency,
        code: "NETWORK",
      });
      setError(unavailable);
      setBusy(false);
    }
  }

  return (
    <div className="checkout">
      <button
        type="button"
        className={secondary ? "plan-cta secondary" : "plan-cta"}
        onClick={start}
        disabled={busy}
      >
        {busy ? messages?.redirecting || "Redirection…" : children}
      </button>
      {error ? (
        <p className="notice" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
