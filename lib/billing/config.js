import {
  DEFAULT_COUNTRY,
  DEFAULT_CURRENCY,
  DEFAULT_LOCALE,
  getConfiguredPriceId,
} from "./pricing.js";

const DEFAULTS = Object.freeze({
  currency: DEFAULT_CURRENCY,
  country: DEFAULT_COUNTRY,
  locale: DEFAULT_LOCALE,
  monthlyAmount: 999,
  yearlyAmount: 9900,
  freeDailyMessages: 20,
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

export function getBillingConfig(env = process.env) {
  const secretKey = env.STRIPE_SECRET_KEY?.trim() || "";
  const entitlementSecret = env.BILLING_COOKIE_SECRET?.trim() || "";
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim() || "";
  const currency = (env.BILLING_CURRENCY || DEFAULTS.currency).toLowerCase();
  const prices = {
    monthly: getConfiguredPriceId(env, "pro", "monthly", currency, currency),
    yearly: getConfiguredPriceId(env, "pro", "yearly", currency, currency),
  };
  const enabled = env.BILLING_ENABLED === "true";
  const ready =
    enabled &&
    Boolean(secretKey) &&
    Boolean(prices.monthly) &&
    Boolean(prices.yearly) &&
    entitlementSecret.length >= 32;

  return {
    enabled,
    ready,
    webhookReady:
      enabled &&
      Boolean(secretKey) &&
      Boolean(webhookSecret) &&
      entitlementSecret.length >= 32,
    // A paywall without a configured payment path would be a dead end.
    enforcement: ready && env.BILLING_ENFORCEMENT === "true",
    provider: env.BILLING_PROVIDER?.trim() || "stripe",
    salesEmail: env.BILLING_SALES_EMAIL?.trim() || "",
    secretKey,
    entitlementSecret,
    webhookSecret,
    prices,
    currency,
    defaultCountry: (env.BILLING_DEFAULT_COUNTRY || DEFAULTS.country).toUpperCase(),
    defaultLocale: env.BILLING_DEFAULT_LOCALE || DEFAULTS.locale,
    amounts: {
      monthly: integer(env.BILLING_PRO_MONTHLY_AMOUNT, DEFAULTS.monthlyAmount),
      yearly: integer(env.BILLING_PRO_YEARLY_AMOUNT, DEFAULTS.yearlyAmount),
    },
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
