import test from "node:test";
import assert from "node:assert/strict";
import { formatMoney } from "../lib/billing/format.js";
import {
  annualSavingPercent,
  detectCountry,
  detectLocale,
  getConfiguredPriceId,
  getConfiguredProductId,
  hasConfiguredPrice,
  listConfiguredPrices,
  listDisplayCurrencies,
  normalizeCurrency,
  readCurrencyPreference,
  resolvePricingContext,
  validatePriceBook,
} from "../lib/billing/pricing.js";

const EUR_ENV = {
  STRIPE_PRICE_PRO_MONTHLY: "price_eur_monthly",
  STRIPE_PRICE_PRO_YEARLY: "price_eur_yearly",
};

const USD_ENV = {
  ...EUR_ENV,
  STRIPE_PRICE_PRO_MONTHLY_USD: "price_usd_monthly",
  STRIPE_PRICE_PRO_YEARLY_USD: "price_usd_yearly",
};

test("the price book is internally consistent", () => {
  const result = validatePriceBook();
  assert.equal(result.ok, true, result.errors.join("; "));
});

test("annual savings are only computed inside one currency", () => {
  assert.equal(
    annualSavingPercent({
      monthlyAmount: 999,
      yearlyAmount: 9900,
      monthlyCurrency: "eur",
      yearlyCurrency: "eur",
    }),
    17,
  );
  assert.equal(
    annualSavingPercent({
      monthlyAmount: 999,
      yearlyAmount: 10900,
      monthlyCurrency: "eur",
      yearlyCurrency: "usd",
    }),
    0,
  );
  assert.equal(
    annualSavingPercent({
      monthlyAmount: 999,
      yearlyAmount: 11988,
      monthlyCurrency: "eur",
      yearlyCurrency: "eur",
    }),
    0,
  );
  assert.equal(annualSavingPercent({}), 0);
});

test("country detection uses platform headers before accept-language", () => {
  assert.equal(
    detectCountry(new Headers({ "cf-ipcountry": "DZ" })),
    "DZ"
  );
  assert.equal(
    detectCountry(new Headers({ "x-vercel-ip-country": "US" })),
    "US"
  );
  assert.equal(
    detectCountry(new Headers({ "accept-language": "fr-DZ,fr;q=0.9" })),
    "DZ"
  );
  assert.equal(
    detectCountry(new Headers({ "accept-language": "fr-dz,fr;q=0.9" })),
    "DZ"
  );
  assert.equal(detectCountry(new Headers(), "FR"), "FR");
});

test("locale detection supports French, English and Arabic", () => {
  assert.equal(
    detectLocale(new Headers({ "accept-language": "ar-AE" }), "AE"),
    "ar-AE"
  );
  assert.equal(
    detectLocale(new Headers({ "accept-language": "en-US" }), "FR"),
    "en"
  );
  assert.equal(
    detectLocale(new Headers({ "accept-language": "fr-DZ" }), "DZ"),
    "fr-DZ"
  );
  assert.equal(detectLocale(new Headers(), "FR", "en-GB"), "en-GB");
});

test("billing defaults drive country and locale when no header is present", () => {
  const pricing = resolvePricingContext({
    headers: new Headers(),
    env: {
      ...EUR_ENV,
      BILLING_DEFAULT_COUNTRY: "AE",
      BILLING_DEFAULT_LOCALE: "ar-AE",
    },
    plan: "pro",
    interval: "monthly",
  });
  assert.equal(pricing.country, "AE");
  assert.equal(pricing.currency, "aed");
  assert.equal(pricing.locale, "ar-AE");
});

test("currency preferences are validated", () => {
  assert.equal(readCurrencyPreference("dahka_currency=usd"), "usd");
  assert.equal(readCurrencyPreference({ dahka_currency: "gbp" }), "gbp");
  assert.equal(readCurrencyPreference("dahka_currency=jpy"), null);
  assert.equal(normalizeCurrency("jpy"), null);
  assert.equal(normalizeCurrency("EUR"), "eur");
});

test("price ids resolve per currency with an EUR fallback", () => {
  assert.equal(
    getConfiguredPriceId(EUR_ENV, "pro", "monthly", "eur"),
    "price_eur_monthly"
  );
  assert.equal(
    getConfiguredPriceId(USD_ENV, "pro", "monthly", "usd"),
    "price_usd_monthly"
  );
  assert.equal(getConfiguredPriceId(EUR_ENV, "pro", "monthly", "gbp"), "");
});

test("Polar product ids resolve per currency with a default fallback", () => {
  const env = {
    POLAR_PRODUCT_PRO_MONTHLY: "prod_default_monthly",
    POLAR_PRODUCT_PRO_YEARLY: "prod_default_yearly",
    POLAR_PRODUCT_PRO_MONTHLY_USD: "prod_usd_monthly",
    POLAR_PRODUCT_PRO_YEARLY_USD: "prod_usd_yearly",
  };
  assert.equal(
    getConfiguredProductId(env, "pro", "monthly", "usd"),
    "prod_usd_monthly"
  );
  assert.equal(
    getConfiguredProductId(env, "pro", "monthly", "gbp"),
    ""
  );
  const pricing = resolvePricingContext({
    headers: new Headers({ "cf-ipcountry": "US" }),
    env,
    provider: "polar",
    plan: "pro",
    interval: "monthly",
  });
  assert.equal(pricing.priceId, "prod_usd_monthly");
  assert.equal(pricing.chargeCurrency, "usd");
  assert.equal(pricing.checkoutAvailable, true);
});

test("a US visitor falls back to EUR when no USD price exists", () => {
  const pricing = resolvePricingContext({
    headers: new Headers({ "cf-ipcountry": "US" }),
    env: EUR_ENV,
    plan: "pro",
    interval: "monthly",
  });
  assert.equal(pricing.currency, "usd");
  assert.equal(pricing.chargeCurrency, "eur");
  assert.equal(pricing.fallback, true);
  assert.equal(pricing.amount, 999);
  assert.equal(pricing.checkoutAvailable, true);
  assert.match(pricing.formatted, /€|EUR/);
});

test("a configured local price is charged in the local currency", () => {
  const pricing = resolvePricingContext({
    headers: new Headers({ "cf-ipcountry": "US" }),
    env: USD_ENV,
    plan: "pro",
    interval: "monthly",
  });
  assert.equal(pricing.currency, "usd");
  assert.equal(pricing.chargeCurrency, "usd");
  assert.equal(pricing.fallback, false);
  assert.equal(pricing.amount, 1099);
  assert.equal(pricing.checkoutAvailable, true);
});

test("the unsuffixed price keys follow BILLING_CURRENCY", () => {
  const pricing = resolvePricingContext({
    headers: new Headers({ "cf-ipcountry": "US" }),
    env: {
      BILLING_CURRENCY: "usd",
      STRIPE_PRICE_PRO_MONTHLY: "price_usd_monthly",
      STRIPE_PRICE_PRO_YEARLY: "price_usd_yearly",
    },
    plan: "pro",
    interval: "monthly",
  });
  assert.equal(pricing.chargeCurrency, "usd");
  assert.equal(pricing.priceId, "price_usd_monthly");
  assert.equal(pricing.fallback, false);
});

test("legacy amount env overrides the default currency display", () => {
  const pricing = resolvePricingContext({
    headers: new Headers({ "cf-ipcountry": "FR" }),
    env: { ...EUR_ENV, BILLING_PRO_MONTHLY_AMOUNT: "1299" },
    plan: "pro",
    interval: "monthly",
  });
  assert.equal(pricing.chargeCurrency, "eur");
  assert.equal(pricing.amount, 1299);
  assert.match(pricing.formatted, /12,99/);
});

test("a local-currency price is never overridden by the default amount", () => {
  const pricing = resolvePricingContext({
    headers: new Headers({ "cf-ipcountry": "US" }),
    env: { ...USD_ENV, BILLING_PRO_MONTHLY_AMOUNT: "1299" },
    plan: "pro",
    interval: "monthly",
  });
  assert.equal(pricing.chargeCurrency, "usd");
  assert.equal(pricing.amount, 1099);
});

test("a cookie preference overrides the detected country", () => {
  const pricing = resolvePricingContext({
    headers: new Headers({ "cf-ipcountry": "FR" }),
    cookies: "dahka_currency=gbp",
    env: EUR_ENV,
    plan: "pro",
    interval: "monthly",
  });
  assert.equal(pricing.currency, "gbp");
  assert.equal(pricing.chargeCurrency, "eur");
  assert.equal(pricing.fallback, true);
});

test("an unsupported requested currency is ignored", () => {
  const pricing = resolvePricingContext({
    headers: new Headers({ "cf-ipcountry": "FR" }),
    env: {},
    plan: "pro",
    interval: "monthly",
    requestedCurrency: "jpy",
  });
  assert.equal(pricing.currency, "eur");
  assert.equal(pricing.checkoutAvailable, false);
});

test("formatting respects zero, two and three decimal currencies", () => {
  assert.match(formatMoney(1099, "usd", "en-US"), /\$10\.99/);
  assert.match(formatMoney(1234, "kwd", "fr-FR"), /1,234/);
  assert.match(formatMoney(6500, "xof", "fr-FR"), /6\s?500/);
});

test("configured prices are discovered in every currency", () => {
  const env = {
    BILLING_CURRENCY: "eur",
    STRIPE_PRICE_PRO_MONTHLY_USD: "price_usd_monthly",
    STRIPE_PRICE_PRO_YEARLY_GBP: "price_gbp_yearly",
  };
  assert.equal(hasConfiguredPrice(env, "stripe", "monthly"), true);
  assert.equal(hasConfiguredPrice(env, "stripe", "yearly"), true);
  const entries = listConfiguredPrices(env, "stripe");
  assert.deepEqual(
    entries
      .map((entry) => `${entry.currency}:${entry.interval}:${entry.priceId}`)
      .sort(),
    ["gbp:yearly:price_gbp_yearly", "usd:monthly:price_usd_monthly"]
  );
});

test("an unconfigured currency is not reported as sellable", () => {
  const env = {
    BILLING_CURRENCY: "eur",
    STRIPE_PRICE_PRO_MONTHLY_USD: "price_usd_monthly",
  };
  assert.equal(hasConfiguredPrice(env, "stripe", "monthly"), true);
  assert.equal(hasConfiguredPrice(env, "stripe", "yearly"), false);
  assert.equal(
    listConfiguredPrices(env, "stripe").some((entry) => entry.currency === "eur"),
    false
  );
});

test("the display currency list starts with EUR", () => {
  assert.equal(listDisplayCurrencies()[0], "eur");
  assert.ok(listDisplayCurrencies().includes("dzd"));
  assert.ok(listDisplayCurrencies().includes("xof"));
});
