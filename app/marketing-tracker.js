"use client";

import { useEffect } from "react";
import { trackEvent } from "../lib/analytics-client.js";

export default function MarketingTracker({ page, locale }) {
  useEffect(() => {
    trackEvent("landing_view", { page, locale });
  }, [page, locale]);

  return null;
}
