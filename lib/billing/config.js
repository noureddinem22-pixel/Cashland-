import { isValidManualPublicKey } from "./manual-license-v2.js";
import {
  DEFAULT_CURRENCY,
  getConfiguredPriceId,
  getConfiguredProductId,
} from "./pricing.js";

const DEFAULTS = Object.freeze({
  currency: DEFAULT_CURRENCY,
  freeDailyMessages: 5,
  proDailyMessages: 100,
  trialDays: 0,
  graceDays: 3,
  siteUrl: "https://dahka-chatbot-repaired.vercel.app",
});

export const ENTITLEMENT_COOKIE = "dahka_entitlement";
export const QUOTA_COOKIE = "dahka_quota";
export const ACTIVE_SUBSCRIPTION_STATUSES = Object.freeze(
  new Set(["active", "trialing", "past_due"]),
);

function integer(value, fallback) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

// An external https order page (e.g. an existing Shopify product, a Polar or
// PayPal payment link) lets the owner take payment without integrating a
// provider API. Only https is accepted so the checkout cannot be downgraded.
function orderUrl(value) {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  try {
    return new URL(raw).protocol === "https:" ? raw : "";
  } catch {
    return "";
  }
}

export function getBillingConfig(env = process.env) {
  const provider = env.BILLING_PROVIDER === "polar" ? "polar" : "stripe";
  const secretKey = env.STRIPE_SECRET_KEY?.trim() || "";
  const entitlementSecret = env.BILLING_COOKIE_SECRET?.trim() || "";
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim() || "";
  const currency = (env.BILLING_CURRENCY || DEFAULTS.currency).toLowerCase();
  const stripePrices = {
    monthly: getConfiguredPriceId(env, "pro", "monthly", currency, currency),
    yearly: getConfiguredPriceId(env, "pro", "yearly", currency, currency),
  };
  const polarToken = env.POLAR_ACCESS_TOKEN?.trim() || "";
  const polarProducts = {
    monthly: getConfiguredProductId(
      env,
      "pro",
      "monthly",
      currency,
      currency
    ),
    yearly: getConfiguredProductId(env, "pro", "yearly", currency, currency),
  };
  const polarWebhookSecret = env.POLAR_WEBHOOK_SECRET?.trim() || "";
  const prices = provider === "polar" ? polarProducts : stripePrices;
  const providerReady =
    provider === "polar"
      ? Boolean(polarToken) &&
        Boolean(polarProducts.monthly || polarProducts.yearly)
      : Boolean(secretKey) &&
        Boolean(stripePrices.monthly || stripePrices.yearly);
  const enabled = env.BILLING_ENABLED === "true";
  const ready = enabled && providerReady && entitlementSecret.length >= 32;
  const manualLicenses = env.MANUAL_LICENSES === "true";
  const manualPublicKey = env.MANUAL_LICENSE_PUBLIC_KEY?.trim() || "";
  const manualKeyConfigured =
    manualPublicKey.length > 0 && isValidManualPublicKey(manualPublicKey);
  const manualReady =
    manualLicenses && (entitlementSecret.length >= 32 || manualKeyConfigured);
  const webhookReady =
    enabled &&
    entitlementSecret.length >= 32 &&
    (provider === "polar"
      ? Boolean(polarWebhookSecret)
      : Boolean(secretKey) && Boolean(webhookSecret));

  return {
    enabled,
    ready,
    manualLicenses,
    manualReady,
    manualPublicKey,
    manualKeyConfigured,
    webhookReady,
    provider,
    // Manual keys are a payment path too: the owner sells offline and issues keys.
    // The free quota and Pro cap are signed cookies, so enforcement still needs
    // the HMAC secret even when Ed25519 licenses are verified without it.
    enforcement:
      (ready || manualReady) &&
      entitlementSecret.length >= 32 &&
      env.BILLING_ENFORCEMENT === "true",
    // The legal contact address is already mandatory and public. Reusing it as
    // the sales fallback keeps /pricing, /services and the B2B cards actionable
    // once the owner configures LEGAL_*, without a second required variable.
    salesEmail:
      env.BILLING_SALES_EMAIL?.trim() ||
      env.LEGAL_CONTACT_EMAIL?.trim() ||
      "",
    orderUrl: orderUrl(env.MANUAL_ORDER_URL),
    secretKey,
    entitlementSecret,
    webhookSecret,
    prices,
    polarToken,
    polarProducts,
    polarApiBase: (env.POLAR_API_BASE || "https://api.polar.sh")
      .trim()
      .replace(/\/+$/, ""),
    polarWebhookSecret,
    currency,
    freeDailyMessages: integer(env.FREE_DAILY_MESSAGES, DEFAULTS.freeDailyMessages),
    proDailyMessages: integer(env.PRO_DAILY_MESSAGES, DEFAULTS.proDailyMessages),
    trialDays: integer(env.BILLING_TRIAL_DAYS, DEFAULTS.trialDays),
    graceDays: integer(env.BILLING_GRACE_DAYS, DEFAULTS.graceDays),
    taxIdCollection: env.STRIPE_TAX_ID_COLLECTION !== "false",
    billingAddressCollection:
      env.STRIPE_BILLING_ADDRESS_COLLECTION || "required",
    siteUrl: (env.BILLING_SITE_URL || DEFAULTS.siteUrl).replace(/\/+$/, ""),
    automaticTax: env.STRIPE_AUTOMATIC_TAX === "true",
  };
}
