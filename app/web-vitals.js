"use client";

import { useReportWebVitals } from "next/web-vitals";
import { trackEvent } from "../lib/analytics-client.js";

// Field data, not lab data: Google ranks on what real visitors measured.
export default function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    const name = String(metric?.name || "").toLowerCase();
    if (!name) return;
    trackEvent("web_vitals", {
      metric: name,
      value: Math.round((Number(metric.value) || 0) * 1000) / 1000,
      rating: metric.rating || "",
    });
  });
  return null;
}
