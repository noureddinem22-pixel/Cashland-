"use client";

import Link from "next/link";
import { trackEvent } from "../lib/analytics-client.js";

export default function MarketingCta({ href, label, source, secondary = false }) {
  return (
    <Link
      className={`plan-cta${secondary ? " secondary" : ""}`}
      href={href}
      onClick={() => trackEvent("upgrade_clicked", { from: source })}
    >
      {label}
    </Link>
  );
}
