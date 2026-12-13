const DEFAULTS = Object.freeze({
  currency: "eur",
  monthlyAmount: 999,
  yearlyAmount: 9900,
  freeDailyMessages: 20,
  proDailyMessages: 100,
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
  const provider = env.BILLING_PROVIDER === "polar" ? "polar" : "stripe";
  const secretKey = env.STRIPE_SECRET_KEY?.trim() || "";
  const entitlementSecret = env.BILLING_COOKIE_SECRET?.trim() || "";
  const stripePrices = {
    monthly: env.STRIPE_PRICE_PRO_MONTHLY?.trim() || "",
    yearly: env.STRIPE_PRICE_PRO_YEARLY?.trim() || "",
  };
  const polarToken = env.POLAR_ACCESS_TOKEN?.trim() || "";
  const polarProducts = {
    monthly: env.POLAR_PRODUCT_PRO_MONTHLY?.trim() || "",
    yearly: env.POLAR_PRODUCT_PRO_YEARLY?.trim() || "",
  };
  const prices = provider === "polar" ? polarProducts : stripePrices;
  const providerReady =
    provider === "polar"
      ? Boolean(polarToken) &&
        Boolean(polarProducts.monthly) &&
        Boolean(polarProducts.yearly)
      : Boolean(secretKey) &&
        Boolean(stripePrices.monthly) &&
        Boolean(stripePrices.yearly);
  const enabled = env.BILLING_ENABLED === "true";
  const ready = enabled && providerReady && entitlementSecret.length >= 32;

  return {
    enabled,
    ready,
    provider,
    // A paywall without a configured payment path would be a dead end.
    enforcement: ready && env.BILLING_ENFORCEMENT === "true",
    secretKey,
    entitlementSecret,
    prices,
    polarToken,
    polarProducts,
    polarApiBase: (env.POLAR_API_BASE || "https://api.polar.sh")
      .trim()
      .replace(/\/+$/, ""),
    polarWebhookSecret: env.POLAR_WEBHOOK_SECRET?.trim() || "",
    currency: (env.BILLING_CURRENCY || DEFAULTS.currency).toLowerCase(),
    amounts: {
      monthly: integer(env.BILLING_PRO_MONTHLY_AMOUNT, DEFAULTS.monthlyAmount),
      yearly: integer(env.BILLING_PRO_YEARLY_AMOUNT, DEFAULTS.yearlyAmount),
    },
    freeDailyMessages: integer(env.FREE_DAILY_MESSAGES, DEFAULTS.freeDailyMessages),
    proDailyMessages: integer(env.PRO_DAILY_MESSAGES, DEFAULTS.proDailyMessages),
    siteUrl: (env.BILLING_SITE_URL || DEFAULTS.siteUrl).replace(/\/+$/, ""),
    automaticTax: env.STRIPE_AUTOMATIC_TAX === "true",
  };
}
