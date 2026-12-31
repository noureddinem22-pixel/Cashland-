import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPriceParams,
  findMatchingPrice,
  planPrices,
  priceEnvName,
  resolveCurrencies,
  runStripeSetup,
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

function stripeStub({ existingProduct = null, existingPrices = [] } = {}) {
  const calls = [];
  const request = async ({ path, method, params }) => {
    calls.push({ path, method, params });
    if (path.startsWith("/v1/products?") && !method) {
      return { data: existingProduct ? [existingProduct] : [] };
    }
    if (path === "/v1/products" && method === "POST") {
      return { id: "prod_new", ...params };
    }
    if (path.startsWith("/v1/prices?") && !method) {
      return { data: existingPrices };
    }
    if (path === "/v1/prices" && method === "POST") {
      return {
        id: `price_${params.currency}_${params.recurring.interval}`,
        ...params,
      };
    }
    throw new Error(`unexpected request ${method || "GET"} ${path}`);
  };
  return { request, calls };
}

test("dry run never creates a product or price", async () => {
  const { request, calls } = stripeStub();
  const output = await runStripeSetup({
    secretKey: "sk_test_x",
    currencies: ["eur"],
    request,
    env: {},
    log: () => {},
  });
  assert.equal(output.STRIPE_PRICE_PRO_MONTHLY, "price_DRY_RUN_EUR_MONTHLY");
  assert.equal(output.STRIPE_PRICE_PRO_YEARLY, "price_DRY_RUN_EUR_YEARLY");
  assert.equal(calls.filter((call) => call.method === "POST").length, 0);
});

test("apply sends Stripe recurring intervals month/year, not monthly/yearly", async () => {
  const { request, calls } = stripeStub();
  const output = await runStripeSetup({
    secretKey: "sk_live_x",
    apply: true,
    currencies: ["eur"],
    request,
    env: {},
    log: () => {},
  });
  assert.equal(output.STRIPE_PRICE_PRO_MONTHLY, "price_eur_month");
  assert.equal(output.STRIPE_PRICE_PRO_YEARLY, "price_eur_year");
  // Regression: price-book labels "monthly"/"yearly" were sent verbatim and
  // Stripe rejected recurring[interval], so no price was ever created.
  const created = calls
    .filter((call) => call.path === "/v1/prices" && call.method === "POST")
    .map((call) => call.params);
  assert.deepEqual(created.map((params) => params.recurring.interval).sort(), [
    "month",
    "year",
  ]);
  assert.deepEqual(
    created.map((params) => params.unit_amount).sort((a, b) => a - b),
    [999, 9900],
  );
});

test("a rerun reuses an existing price whose recurring interval is month", async () => {
  const { request } = stripeStub({
    existingProduct: { id: "prod_existing", name: "DAHKA Pro" },
    existingPrices: [
      {
        id: "price_reuse_month",
        active: true,
        type: "recurring",
        currency: "eur",
        unit_amount: 999,
        recurring: { interval: "month" },
      },
    ],
  });
  const output = await runStripeSetup({
    secretKey: "sk_live_x",
    apply: false,
    currencies: ["eur"],
    request,
    env: {},
    log: () => {},
  });
  assert.equal(output.STRIPE_PRICE_PRO_MONTHLY, "price_reuse_month");
  assert.equal(output.STRIPE_PRICE_PRO_YEARLY, "price_DRY_RUN_EUR_YEARLY");
});

test("runStripeSetup requires a secret key", async () => {
  await assert.rejects(
    runStripeSetup({ secretKey: "" }),
    /STRIPE_SECRET_KEY is required/,
  );
});
