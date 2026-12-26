import { isValidManualPublicKey } from "./manual-license-v2.js";
import {
  DEFAULT_CURRENCY,
  getConfiguredPriceId,
  getConfiguredProductId,
  hasConfiguredPrice,
  normalizeCurrency,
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
// The free quota is a soft per-browser cap: clearing the cookie resets it. A
// public fallback keeps the funnel working when no server secret is configured.
// Paid access never uses this value; manual keys are verified from their
// HttpOnly license cookie with MANUAL_LICENSE_PUBLIC_KEY.
export const PUBLIC_QUOTA_SECRET = "dahka-public-free-quota-v1-soft-limit";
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

// A market-specific payment page per currency (Polar payment link, PayPal,
// Shopify product per market) lets the owner take the local amount without a
// provider API. Keys follow the same <CUR> suffix as the provider price IDs.
function perCurrencyOrderUrls(env) {
  const urls = {};
  for (const [key, value] of Object.entries(env || {})) {
    const match = /^MANUAL_ORDER_URL_([A-Z]{3})$/.exec(key);
    if (!match) continue;
    const currency = normalizeCurrency(match[1]);
    const url = orderUrl(value);
    if (currency && url) urls[currency] = url;
  }
  return urls;
}

// Picks the market-specific order page for the visitor's currency, falling back
// to the single MANUAL_ORDER_URL. Returns "" when neither is configured.
export function resolveManualOrderUrl(config, currency) {
  const code = normalizeCurrency(currency);
  if (code && config?.orderUrls?.[code]) return config.orderUrls[code];
  return config?.orderUrl || "";
}

// wa.me expects an international number without "+", separators or a trunk
// prefix. A malformed value hides the WhatsApp CTA instead of producing a
// dead link.
function whatsappNumber(value) {
  const digits = (value ?? "").replace(/\D/g, "");
  const normalized = digits.startsWith("00") ? digits.slice(2) : digits;
  return /^[1-9]\d{7,14}$/.test(normalized) ? normalized : "";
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
  const monthlyPriceConfigured = hasConfiguredPrice(env, provider, "monthly");
  const yearlyPriceConfigured = hasConfiguredPrice(env, provider, "yearly");
  const anyPriceConfigured = monthlyPriceConfigured || yearlyPriceConfigured;
  const providerReady =
    (provider === "polar" ? Boolean(polarToken) : Boolean(secretKey)) &&
    anyPriceConfigured;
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
  const quotaSecret =
    entitlementSecret.length >= 32 ? entitlementSecret : PUBLIC_QUOTA_SECRET;
  const baseOrderUrl = orderUrl(env.MANUAL_ORDER_URL);
  const orderUrls = perCurrencyOrderUrls(env);
  // A manual order channel exists when any order page is configured, whether a
  // single global link or one per market currency.
  const manualOrderConfigured = Boolean(
    baseOrderUrl || Object.keys(orderUrls).length > 0,
  );

  return {
    enabled,
    ready,
    manualLicenses,
    manualReady,
    manualPublicKey,
    manualKeyConfigured,
    webhookReady,
    provider,
    // Manual keys are a payment path too: the owner sells offline and issues
    // keys. Ed25519 keys are verified from their HttpOnly cookie, so the free
    // quota can run without a server secret. The quota cookie then uses a
    // public fallback and is only a soft per-browser limit.
    enforcement:
      (ready || manualReady) && env.BILLING_ENFORCEMENT === "true",
    quotaSecret,
    quotaSecretPublic: entitlementSecret.length < 32,
    // The legal contact address is already mandatory and public. Reusing it as
    // the sales fallback keeps /pricing, /services and the B2B cards actionable
    // once the owner configures LEGAL_*, without a second required variable.
    salesEmail:
      env.BILLING_SALES_EMAIL?.trim() ||
      env.LEGAL_CONTACT_EMAIL?.trim() ||
      "",
    orderUrl: baseOrderUrl,
    orderUrls,
    manualOrderConfigured,
    whatsapp: whatsappNumber(env.BILLING_WHATSAPP_NUMBER),
    secretKey,
    entitlementSecret,
    webhookSecret,
    prices,
    monthlyPriceConfigured,
    yearlyPriceConfigured,
    anyPriceConfigured,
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
