"use client";

import { useEffect } from "react";
import { trackEvent } from "../../lib/analytics-client.js";

export default function PricingTracker({
  locale,
  currency,
  checkoutStatus,
  billingReady,
  checkoutAvailable,
  manualAvailable,
  whatsappAvailable,
}) {
  useEffect(() => {
    trackEvent("pricing_view", {
      locale,
      currency,
      billing_ready: Boolean(billingReady),
      checkout_available: Boolean(checkoutAvailable),
      manual_available: Boolean(manualAvailable),
      whatsapp_available: Boolean(whatsappAvailable),
    });
    if (checkoutStatus === "success") {
      trackEvent("checkout_success", { locale, currency });
    } else if (checkoutStatus) {
      trackEvent("checkout_failed", { locale, currency, code: checkoutStatus });
    }
  }, [
    locale,
    currency,
    checkoutStatus,
    billingReady,
    checkoutAvailable,
    manualAvailable,
    whatsappAvailable,
  ]);

  return null;
}
