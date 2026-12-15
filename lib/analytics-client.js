import { readAttributionCookie } from "./attribution.js";

export function trackEvent(name, props = {}) {
  if (typeof window === "undefined") return;
  const payload = JSON.stringify({
    name,
    props: { ...readAttributionCookie(document.cookie), ...props },
    path: window.location.pathname,
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/events", blob)) return;
    }
  } catch {
    // Fall back to fetch below.
  }

  fetch("/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {});
}
