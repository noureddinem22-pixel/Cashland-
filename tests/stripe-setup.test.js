import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPriceParams,
  findMatchingPrice,
  planPrices,
  priceEnvName,
  resolveCurrencies,
} from "../scripts/stripe-setup.mjs";

test("price environment names follow the configured default currency", () => {
  assert.equal(priceEnvName("monthly", "eur", "eur"), "STRIPE_PRICE_PRO_MONTHLY");
  assert.equal(priceEnvName("yearly", "usd", "eur"), "STRIPE_PRICE_PRO_YEARLY_USD");
});

test("price matching requires the exact recurring interval and amount", () => {
  const prices = [
    {
      id: "price_monthly",
      active: true,
      type: "recurring",
      currency: "eur",
      unit_amount: 999,
      recurring: { interval: "month" },
    },
  ];
  assert.equal(
    findMatchingPrice(prices, {
      interval: "month",
      currency: "eur",
      amount: 999,
    })?.id,
    "price_monthly",
  );
  assert.equal(
    findMatchingPrice(prices, {
      interval: "year",
      currency: "eur",
      amount: 999,
    }),
    null,
  );
  assert.equal(
    findMatchingPrice(prices, {
      interval: "month",
      currency: "eur",
      amount: 1099,
    }),
    null,
  );
  const inclusive = [{ ...prices[0], tax_behavior: "inclusive" }];
  assert.equal(
    findMatchingPrice(inclusive, {
      interval: "month",
      currency: "eur",
      amount: 999,
      taxBehavior: "inclusive",
    })?.id,
    "price_monthly",
  );
  assert.equal(
    findMatchingPrice(inclusive, {
      interval: "month",
      currency: "eur",
      amount: 999,
      taxBehavior: "exclusive",
    }),
    null,
  );
});

test("price creation payload uses Stripe recurring fields", () => {
  assert.deepEqual(
    buildPriceParams({
      productId: "prod_123",
      interval: "year",
      currency: "eur",
      amount: 9900,
    }),
    {
      product: "prod_123",
      currency: "eur",
      unit_amount: 9900,
      nickname: "DAHKA Pro year",
      recurring: { interval: "year" },
    },
  );
  assert.equal(
    buildPriceParams({
      productId: "prod_123",
      interval: "year",
      currency: "eur",
      amount: 9900,
      taxBehavior: "inclusive",
    }).tax_behavior,
    "inclusive",
  );
  assert.equal(
    buildPriceParams({
      productId: "prod_123",
      interval: "year",
      currency: "eur",
      amount: 9900,
      taxBehavior: "vat",
    }).tax_behavior,
    undefined,
  );
});

test("resolveCurrencies parses a list, dedupes and rejects unsupported codes", () => {
  assert.deepEqual(resolveCurrencies({ raw: "eur,usd, EUR ,gbp" }), [
    "eur",
    "usd",
    "gbp",
  ]);
  assert.deepEqual(
    resolveCurrencies({ raw: undefined, env: { BILLING_CURRENCY: "usd" } }),
    ["usd"],
  );
  assert.throws(() => resolveCurrencies({ raw: "eur,zzz" }), /Unsupported currency/);
  assert.throws(() => resolveCurrencies({ raw: "" }), /No currencies selected/);
});

test("resolveCurrencies --all covers every price-book currency", () => {
  const all = resolveCurrencies({ all: true });
  assert.ok(all.includes("eur"));
  assert.ok(all.includes("usd"));
  assert.ok(all.includes("dzd"));
  assert.equal(new Set(all).size, all.length);
});

test("planPrices maps currencies to amounts and env names, erroring on gaps", () => {
  const plan = planPrices(["eur", "usd"], "eur");
  assert.deepEqual(plan[0], {
    currency: "eur",
    monthly: 999,
    yearly: 9900,
    monthlyEnv: "STRIPE_PRICE_PRO_MONTHLY",
    yearlyEnv: "STRIPE_PRICE_PRO_YEARLY",
  });
  assert.equal(plan[1].monthlyEnv, "STRIPE_PRICE_PRO_MONTHLY_USD");
  assert.equal(plan[1].yearly, 10900);
  assert.throws(() => planPrices(["zzz"], "eur"), /No ZZZ price/);
});
