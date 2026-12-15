"use client";

import { trackEvent } from "../../lib/analytics-client.js";

export default function ProductLink({ href, product, children }) {
  return (
    <a
      className="plan-cta"
      href={href}
      target="_blank"
      rel="sponsored noopener noreferrer"
      onClick={() => trackEvent("product_click", { product })}
    >
      {children}
    </a>
  );
}
