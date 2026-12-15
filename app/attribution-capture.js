"use client";

import { useEffect } from "react";
import {
  ATTRIBUTION_KEYS,
  attributionCookie,
  sanitizeAttribution,
} from "../lib/attribution.js";

export default function AttributionCapture() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const found = {};
    for (const key of ATTRIBUTION_KEYS) {
      const value = params.get(key);
      if (value) found[key] = value;
    }
    const cookie = attributionCookie(sanitizeAttribution(found), {
      secure: window.location.protocol === "https:",
    });
    if (cookie) document.cookie = cookie;
  }, []);

  return null;
}
