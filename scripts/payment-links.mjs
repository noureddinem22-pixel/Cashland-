#!/usr/bin/env node
// Emits the MANUAL_ORDER_URL[_<CUR>] env block from owner-supplied payment pages
// (Stripe Payment Link, PayPal, Revolut, Wise, Shopify…). No provider API call.
//   npm run payment:links -- --set EUR=https://… --set USD=https://…
//   npm run payment:links -- --set EUR=https://… --json
import { parseArgs } from "node:util";
import { buildPaymentLinkEnv } from "../lib/billing/payment-links.js";

const { values } = parseArgs({
  options: {
    set: { type: "string", multiple: true, default: [] },
    default: { type: "string", default: "eur" },
    json: { type: "boolean", default: false },
  },
});

const links = {};
for (const entry of values.set) {
  const index = String(entry).indexOf("=");
  if (index <= 0) {
    console.error(`Invalid --set "${entry}" (expected CUR=https://…)`);
    process.exit(1);
  }
  links[String(entry).slice(0, index)] = String(entry).slice(index + 1);
}

const result = buildPaymentLinkEnv({ links, defaultCurrency: values.default });

if (values.json) {
  console.log(JSON.stringify(result, null, 2));
} else if (!result.ok) {
  for (const error of result.errors) {
    console.error(`INVALID ${error.currency}: ${error.code}`);
  }
  console.error("No env block printed. Fix the links above and retry.");
} else {
  console.log("# Paste these into the Vercel dashboard (Environment Variables):");
  for (const line of result.lines) console.log(line);
  console.log(
    `\n# Default market: ${result.defaultCurrency.toUpperCase()}. Other currencies fall back to MANUAL_ORDER_URL.`,
  );
}

process.exit(result.ok ? 0 : 1);
