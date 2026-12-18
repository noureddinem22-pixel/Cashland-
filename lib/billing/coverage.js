import {
  PRICE_BOOK,
  getConfiguredPriceId,
  getConfiguredProductId,
  getPrice,
  normalizeCurrency,
} from "./pricing.js";

const PROVIDER_PREFIX = Object.freeze({
  stripe: "STRIPE_PRICE",
  polar: "POLAR_PRODUCT",
});

// Reports, per currency, whether a provider price/product is configured for the
// monthly and yearly intervals. Pure: reads only the passed env object.
export function coverageReport({
  env = process.env,
  provider = "stripe",
  currencies,
} = {}) {
  const prefix = PROVIDER_PREFIX[provider] || PROVIDER_PREFIX.stripe;
  const defaultCurrency =
    normalizeCurrency(env.BILLING_CURRENCY) || PRICE_BOOK.defaultCurrency;
  // A manual Ed25519 key is not tied to a provider price, so any currency with a
  // price-book amount can be sold offline once MANUAL_LICENSES is on. Reporting
  // only provider coverage made every currency look unsellable to an owner who
  // sells by bank transfer or WhatsApp.
  const manualEnabled = env.MANUAL_LICENSES === "true";
  const resolve = provider === "polar" ? getConfiguredProductId : getConfiguredPriceId;

  const requested =
    currencies && currencies.length
      ? currencies
      : Object.keys(PRICE_BOOK.plans.pro.monthly);
  const list = [...new Set(requested.map((c) => normalizeCurrency(c)).filter(Boolean))];

  const rows = list.map((currency) => {
    const monthlyId = resolve(env, "pro", "monthly", currency, defaultCurrency);
    const yearlyId = resolve(env, "pro", "yearly", currency, defaultCurrency);
    const monthlyAmount = getPrice("pro", "monthly", currency);
    const yearlyAmount = getPrice("pro", "yearly", currency);
    const sellableMonthly = Boolean(monthlyId);
    const sellableYearly = Boolean(yearlyId);
    const keyFor = (interval) =>
      currency === defaultCurrency
        ? `${prefix}_PRO_${interval.toUpperCase()}`
        : `${prefix}_PRO_${interval.toUpperCase()}_${currency.toUpperCase()}`;
    const missingKeys = [];
    if (!sellableMonthly) missingKeys.push(keyFor("monthly"));
    if (!sellableYearly) missingKeys.push(keyFor("yearly"));
    return {
      currency,
      monthlyAmount,
      yearlyAmount,
      sellableMonthly,
      sellableYearly,
      sellable: sellableMonthly || sellableYearly,
      manualSellable: Boolean(monthlyAmount || yearlyAmount),
      missingKeys,
    };
  });

  const sellable = rows.filter((r) => r.sellable).length;
  const manualSellable = rows.filter((r) => r.manualSellable).length;
  return {
    provider,
    defaultCurrency,
    rows,
    summary: {
      total: rows.length,
      sellable,
      missing: rows.length - sellable,
      coveragePct: rows.length ? Math.round((sellable / rows.length) * 100) : 0,
      manualEnabled,
      manualSellable,
    },
  };
}
