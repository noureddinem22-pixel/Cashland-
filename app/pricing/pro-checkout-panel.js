"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { checkoutErrorMessage } from "../../lib/billing/messages.js";
import CheckoutButton from "./checkout-button.js";

export default function ProCheckoutPanel({
  yearly,
  monthly,
  subscribeYearly,
  annualBadge,
  subscribeMonthly,
  messages,
}) {
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [consentError, setConsentError] = useState("");
  const checkboxId = useId();
  const checkboxRef = useRef(null);

  function handleMissingConsent() {
    setConsentError(checkoutErrorMessage(messages, "WITHDRAWAL_WAIVER_REQUIRED"));
    if (checkboxRef.current) {
      checkboxRef.current.focus();
    }
  }

  return (
    <div className="plan-actions">
      <div className="checkout-consent">
        <label className="checkout-consent__label" htmlFor={checkboxId}>
          <input
            ref={checkboxRef}
            id={checkboxId}
            type="checkbox"
            className="checkout-consent__checkbox"
            checked={consentAccepted}
            onChange={(event) => {
              const checked = event.target.checked;
              setConsentAccepted(checked);
              if (checked && consentError) {
                setConsentError("");
              }
            }}
            required
          />
          <span className="checkout-consent__text">
            <strong>{messages.consentTitle}</strong> {messages.consentLabel}{" "}
            <Link href="/cgv" target="_blank" rel="noopener noreferrer">
              {messages.consentTermsLink}
            </Link>
            {" · "}
            <Link
              href="/confidentialite"
              target="_blank"
              rel="noopener noreferrer"
            >
              {messages.consentPrivacyLink}
            </Link>
          </span>
        </label>
        {consentError ? (
          <p className="notice" role="alert">
            {consentError}
          </p>
        ) : null}
      </div>

      {yearly?.checkoutAvailable ? (
        <CheckoutButton
          interval="yearly"
          plan="pro"
          amount={yearly.amount}
          currency={yearly.chargeCurrency}
          country={yearly.country}
          messages={messages}
          consentAccepted={consentAccepted}
          onMissingConsent={handleMissingConsent}
        >
          <span>{subscribeYearly}</span>
          <span className="badge">{annualBadge}</span>
        </CheckoutButton>
      ) : null}

      {monthly?.checkoutAvailable ? (
        <CheckoutButton
          interval="monthly"
          plan="pro"
          amount={monthly.amount}
          currency={monthly.chargeCurrency}
          country={monthly.country}
          messages={messages}
          secondary={Boolean(yearly?.checkoutAvailable)}
          consentAccepted={consentAccepted}
          onMissingConsent={handleMissingConsent}
        >
          {subscribeMonthly}
        </CheckoutButton>
      ) : null}
    </div>
  );
}
