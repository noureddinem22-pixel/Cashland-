import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPriceParams,
  findMatchingPrice,
  priceEnvName,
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
});
