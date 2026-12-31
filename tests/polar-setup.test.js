import test from "node:test";
import assert from "node:assert/strict";

import { coverageReport } from "../lib/billing/coverage.js";
import { PRICE_BOOK, getConfiguredProductId } from "../lib/billing/pricing.js";
import {
  buildProductPayload,
  findMatchingProduct,
  planPrices,
  planPolarProducts,
  polarEnvName,
  productName,
  resolveCurrencies,
  runPolarSetup,
} from "../scripts/polar-setup.mjs";

test("Polar env names follow the default and per-currency convention", () => {
  assert.equal(polarEnvName("monthly", "eur", "eur"), "POLAR_PRODUCT_PRO_MONTHLY");
  assert.equal(polarEnvName("yearly", "usd", "eur"), "POLAR_PRODUCT_PRO_YEARLY_USD");
});

test("generated env names are the ones the runtime reads", () => {
  const env = { POLAR_PRODUCT_PRO_MONTHLY_USD: "prod_runtime" };
  assert.equal(polarEnvName("monthly", "usd", "eur"), "POLAR_PRODUCT_PRO_MONTHLY_USD");
  assert.equal(
    getConfiguredProductId(env, "pro", "monthly", "usd", "eur"),
    "prod_runtime",
  );
});

test("currency selection normalizes, deduplicates and rejects unknown codes", () => {
  assert.deepEqual(resolveCurrencies({ raw: "eur, USD, eur" }), ["eur", "usd"]);
  assert.ok(resolveCurrencies({ all: true }).length >= 30);
  assert.throws(() => resolveCurrencies({ raw: "xxx" }), /Unsupported currency/);
  assert.throws(() => resolveCurrencies({ raw: "" }), /No currencies selected/);
});

test("plan prices keep the price-book minor units, including 3-decimal currencies", () => {
  const [eur, kwd] = planPrices(["eur", "kwd"]);
  assert.equal(eur.monthly, 999);
  assert.equal(eur.yearly, 9900);
  assert.equal(kwd.monthly, 3500);
  assert.equal(kwd.yearly, 35000);
  assert.equal(kwd.monthlyEnv, "POLAR_PRODUCT_PRO_MONTHLY_KWD");
});

test("the product payload is a recurring fixed price with idempotent metadata", () => {
  const payload = buildProductPayload({
    interval: "monthly",
    currency: "usd",
    amount: 1099,
  });
  assert.equal(payload.name, productName("monthly", "usd"));
  assert.equal(payload.recurring_interval, "month");
  assert.equal(payload.recurring_interval_count, 1);
  assert.deepEqual(payload.prices, [
    { amount_type: "fixed", price_amount: 1099, price_currency: "usd" },
  ]);
  assert.equal(payload.metadata.dahka_plan, "pro");
  assert.equal(payload.metadata.dahka_interval, "monthly");
  assert.equal(payload.metadata.dahka_currency, "usd");
});

test("product matching uses metadata, ignores archived products and reports price drift", () => {
  const product = {
    id: "prod_1",
    name: "DAHKA Pro USD monthly",
    is_archived: false,
    metadata: {
      dahka_plan: "pro",
      dahka_interval: "monthly",
      dahka_currency: "usd",
    },
    prices: [{ price_currency: "usd", price_amount: 1099 }],
  };
  const found = findMatchingProduct([product], {
    interval: "monthly",
    currency: "usd",
    amount: 1099,
  });
  assert.equal(found.product, product);
  assert.equal(found.priceMatches, true);

  const drifted = findMatchingProduct([product], {
    interval: "monthly",
    currency: "usd",
    amount: 999,
  });
  assert.equal(drifted.priceMatches, false);
  assert.equal(
    findMatchingProduct([{ ...product, is_archived: true }], {
      interval: "monthly",
      currency: "usd",
      amount: 1099,
    }),
    null,
  );
});

test("dry run lists products and never creates", async () => {
  const calls = [];
  const request = async (args) => {
    calls.push(args);
    return { items: [] };
  };
  const output = await runPolarSetup({
    token: "polar_oat_test",
    currencies: ["eur", "usd"],
    request,
    env: {},
    log: () => {},
  });
  assert.equal(calls.length, 1);
  assert.equal(output.POLAR_PRODUCT_PRO_MONTHLY, "prod_DRY_RUN_EUR_MONTHLY");
  assert.equal(output.POLAR_PRODUCT_PRO_YEARLY_USD, "prod_DRY_RUN_USD_YEARLY");

  const report = coverageReport({
    env: output,
    provider: "polar",
    currencies: ["eur", "usd"],
  });
  assert.equal(report.summary.sellable, 2);
  assert.equal(report.summary.missing, 0);
});

test("apply creates one recurring product per currency and interval", async () => {
  let sequence = 0;
  const request = async ({ method, body }) => {
    if (!method) return { items: [] };
    sequence += 1;
    return { id: `prod_${sequence}`, ...body };
  };
  const output = await runPolarSetup({
    token: "polar_oat_test",
    currencies: ["usd"],
    apply: true,
    request,
    env: {},
    log: () => {},
  });
  assert.equal(output.POLAR_PRODUCT_PRO_MONTHLY_USD, "prod_1");
  assert.equal(output.POLAR_PRODUCT_PRO_YEARLY_USD, "prod_2");
});

test("existing products and environment IDs are reused", async () => {
  const existing = {
    id: "prod_existing",
    is_archived: false,
    metadata: {
      dahka_plan: "pro",
      dahka_interval: "monthly",
      dahka_currency: "usd",
    },
    prices: [{ price_currency: "usd", price_amount: 1099 }],
  };
  const output = await runPolarSetup({
    token: "polar_oat_test",
    currencies: ["usd"],
    request: async () => ({ items: [existing] }),
    env: { POLAR_PRODUCT_PRO_YEARLY_USD: "prod_from_env" },
    log: () => {},
  });
  assert.equal(output.POLAR_PRODUCT_PRO_MONTHLY_USD, "prod_existing");
  assert.equal(output.POLAR_PRODUCT_PRO_YEARLY_USD, "prod_from_env");
});

test("a missing token fails before any network call", async () => {
  await assert.rejects(
    runPolarSetup({ token: "", currencies: ["eur"], request: async () => ({}) }),
    /POLAR_ACCESS_TOKEN is required/,
  );
});

test("one failing currency keeps the products that did get created", async () => {
  const failed = [];
  const request = async ({ method, body }) => {
    if (!method) return { items: [] };
    const currency = body.prices[0].price_currency;
    if (currency === "usd") throw new Error("Currency not supported: usd");
    return { id: `prod_${currency}_${body.metadata.dahka_interval}`, ...body };
  };
  const output = await runPolarSetup({
    token: "polar_oat_test",
    currencies: ["eur", "usd"],
    apply: true,
    request,
    env: {},
    log: () => {},
    failed,
  });
  assert.equal(output.POLAR_PRODUCT_PRO_MONTHLY, "prod_eur_monthly");
  assert.equal(output.POLAR_PRODUCT_PRO_YEARLY, "prod_eur_yearly");
  assert.equal(output.POLAR_PRODUCT_PRO_MONTHLY_USD, undefined);
  assert.equal(failed.length, 2);
  assert.deepEqual(
    failed.map((item) => item.currency),
    ["usd", "usd"],
  );
  assert.match(failed[0].reason, /Currency not supported/);
});

test("offline plan exposes every product in the currency's own minor unit", () => {
  const plan = planPolarProducts(["eur", "xof", "kwd", "tnd"]);
  assert.equal(plan.length, 8);
  const byName = Object.fromEntries(plan.map((item) => [item.envName, item]));

  // XOF has no subunit: 6500 means 6 500 F CFA, never 65.00.
  assert.equal(byName.POLAR_PRODUCT_PRO_MONTHLY_XOF.amount, 6500);
  assert.equal(byName.POLAR_PRODUCT_PRO_YEARLY_XOF.amount, 65000);
  // KWD and TND carry three decimals.
  assert.equal(byName.POLAR_PRODUCT_PRO_MONTHLY_KWD.amount, 3500);
  assert.equal(byName.POLAR_PRODUCT_PRO_MONTHLY_TND.amount, 29999);
  assert.equal(byName.POLAR_PRODUCT_PRO_MONTHLY.amount, 999);
});

test("offline plan payloads match the price book and stay token-free", () => {
  const plan = planPolarProducts(["usd"]);
  for (const item of plan) {
    assert.equal(item.payload.prices[0].price_amount, item.amount);
    assert.equal(item.payload.prices[0].price_currency, "usd");
    assert.equal(item.payload.recurring_interval, item.interval === "monthly" ? "month" : "year");
    assert.equal(item.payload.metadata.dahka_currency, "usd");
    assert.equal(item.payload.metadata.dahka_interval, item.interval);
  }
  assert.equal(plan[0].envName, "POLAR_PRODUCT_PRO_MONTHLY_USD");
  assert.equal(plan[1].envName, "POLAR_PRODUCT_PRO_YEARLY_USD");
});

test("every price-book currency plans a monthly and a yearly product", () => {
  const currencies = Object.keys(PRICE_BOOK.plans.pro.monthly);
  const plan = planPolarProducts(currencies);
  assert.equal(plan.length, currencies.length * 2);
  for (const item of plan) {
    assert.ok(Number.isInteger(item.amount) && item.amount > 0, item.envName);
  }
});
