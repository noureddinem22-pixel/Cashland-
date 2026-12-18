#!/usr/bin/env node
import { getBillingConfig } from "../lib/billing/config.js";
import { getPrice } from "../lib/billing/pricing.js";
import { evaluateBillingReadiness } from "../lib/billing/readiness.js";
import {
  normalizeTaxBehavior,
  validateStripePrice,
} from "../lib/billing/stripe-price-check.js";
import { validatePolarProduct } from "../lib/billing/polar-price-check.js";
import { applyVercelEnv } from "../lib/deploy-env.js";

const args = new Set(process.argv.slice(2));
const deployEnv = applyVercelEnv();
const report = evaluateBillingReadiness();

function mask(value) {
  const text = String(value || "");
  return text.length <= 6 ? "***" : `***${text.slice(-6)}`;
}

async function checkStripe(config) {
  const errors = [];
  const rawTaxBehavior = process.env.STRIPE_TAX_BEHAVIOR?.trim() || "";
  const taxBehavior = normalizeTaxBehavior(rawTaxBehavior);
  if (rawTaxBehavior && !taxBehavior) {
    errors.push("STRIPE_TAX_BEHAVIOR must be inclusive, exclusive or unspecified.");
  }
  const auth = Buffer.from(`${config.secretKey}:`).toString("base64");
  for (const [interval, priceId] of Object.entries(config.prices)) {
    if (!priceId) continue;
    try {
      const response = await fetch(
        `https://api.stripe.com/v1/prices/${encodeURIComponent(priceId)}`,
        {
          headers: { authorization: `Basic ${auth}` },
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!response.ok) {
        errors.push(
          `Stripe price ${interval} (${mask(priceId)}) is not readable (${response.status}).`,
        );
        continue;
      }
      const price = await response.json();
      const amount = getPrice("pro", interval, config.currency);
      for (const reason of validateStripePrice(price, {
        interval,
        currency: config.currency,
        amount,
        taxBehavior,
      })) {
        errors.push(`Stripe price ${interval} (${mask(priceId)}): ${reason}.`);
      }
    } catch {
      errors.push(`Stripe price ${interval} check failed (network).`);
    }
  }
  return errors;
}

async function checkPolar(config) {
  const errors = [];
  for (const [interval, productId] of Object.entries(config.polarProducts)) {
    if (!productId) continue;
    try {
      const response = await fetch(
        `${config.polarApiBase}/v1/products/${encodeURIComponent(productId)}`,
        {
          headers: { authorization: `Bearer ${config.polarToken}` },
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!response.ok) {
        errors.push(
          `Polar product ${interval} (${mask(productId)}) is not readable (${response.status}).`,
        );
        continue;
      }
      const product = await response.json().catch(() => null);
      const amount = getPrice("pro", interval, config.currency);
      for (const reason of validatePolarProduct(product, {
        interval,
        currency: config.currency,
        amount,
      })) {
        errors.push(`Polar product ${interval} (${mask(productId)}): ${reason}.`);
      }
    } catch {
      errors.push(`Polar product ${interval} check failed (network).`);
    }
  }
  return errors;
}

if (args.has("--check-provider")) {
  const config = getBillingConfig();
  const errors =
    config.provider === "polar" ? await checkPolar(config) : await checkStripe(config);
  report.blockers.push(
    ...errors.map((message) => ({ code: "PROVIDER_CHECK_FAILED", message })),
  );
  report.ok = report.blockers.length === 0;
}

if (args.has("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Billing provider: ${report.provider}`);
  if (deployEnv.applied > 0) {
    console.log(
      `Config: process.env + ${deployEnv.source} (${deployEnv.applied} variable${deployEnv.applied > 1 ? "s" : ""})`,
    );
  }
  console.log(`Enforcement: ${report.enforcement ? "on" : "off"}`);
  console.log(`Trial days: ${report.trialDays}`);
  console.log(report.ok ? "Billing preflight: READY" : "Billing preflight: BLOCKED");
  for (const item of report.blockers)
    console.log(`- BLOCKER ${item.code}: ${item.message}`);
  for (const item of report.warnings)
    console.log(`- WARNING ${item.code}: ${item.message}`);
  if (!args.has("--check-provider")) {
    console.log("Run with --check-provider to verify provider IDs over the network.");
  }
}

process.exit(report.ok ? 0 : 1);
