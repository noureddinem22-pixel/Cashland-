"use client";

import { useEffect } from "react";
import { trackEvent } from "../../lib/analytics-client.js";

export default function PricingTracker({ locale, currency, checkoutStatus }) {
  useEffect(() => {
    trackEvent("pricing_view", { locale, currency });
    if (checkoutStatus === "success") {
      trackEvent("checkout_success", { locale, currency });
    } else if (checkoutStatus) {
      trackEvent("checkout_failed", { locale, currency, code: checkoutStatus });
    }
  }, [locale, currency, checkoutStatus]);

  return null;
}
