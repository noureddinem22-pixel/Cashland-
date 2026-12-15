"use client";

import { useEffect } from "react";
import { trackEvent } from "../../lib/analytics-client.js";

export default function CatalogTracker({ locale, count }) {
  useEffect(() => {
    trackEvent("catalog_view", { locale, count });
  }, [locale, count]);

  return null;
}
