"use client";

import { useState } from "react";

export default function CheckoutButton({
  interval,
  currency,
  country,
  children,
  secondary = false,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          interval,
          ...(currency ? { currency } : {}),
          ...(country ? { country } : {}),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.url !== "string") {
        throw new Error(data.error || "Le paiement est indisponible.");
      }
      window.location.assign(data.url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Le paiement est indisponible."
      );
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
        {busy ? "Redirection…" : children}
      </button>
      {error ? (
        <p className="notice" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
