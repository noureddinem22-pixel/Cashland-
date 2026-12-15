import test from "node:test";
import assert from "node:assert/strict";
import {
  expectedStripeInterval,
  validateStripePrice,
} from "../lib/billing/stripe-price-check.js";

const PRICE = Object.freeze({
  active: true,
  type: "recurring",
  currency: "eur",
  unit_amount: 999,
  recurring: { interval: "month" },
});

test("a matching recurring Stripe price has no errors", () => {
  assert.deepEqual(
    validateStripePrice(PRICE, {
      interval: "monthly",
      currency: "eur",
      amount: 999,
    }),
    [],
  );
});

test("Stripe interval mapping covers monthly and yearly", () => {
  assert.equal(expectedStripeInterval("monthly"), "month");
  assert.equal(expectedStripeInterval("yearly"), "year");
  assert.equal(expectedStripeInterval("weekly"), "");
});

test("inactive, one-off, wrong interval, currency and amount are rejected", () => {
  assert.deepEqual(
    validateStripePrice(
      { ...PRICE, active: false },
      { interval: "monthly", currency: "eur", amount: 999 },
    ),
    ["price is inactive"],
  );
  assert.deepEqual(
    validateStripePrice(
      { ...PRICE, type: "one_time" },
      { interval: "monthly", currency: "eur", amount: 999 },
    ),
    ["price is not recurring"],
  );
  assert.deepEqual(
    validateStripePrice(PRICE, {
      interval: "yearly",
      currency: "eur",
      amount: 999,
    }),
    ["recurring interval is month, expected year"],
  );
  assert.deepEqual(
    validateStripePrice(PRICE, {
      interval: "monthly",
      currency: "usd",
      amount: 999,
    }),
    ["currency is eur, expected usd"],
  );
  assert.deepEqual(
    validateStripePrice(PRICE, {
      interval: "monthly",
      currency: "eur",
      amount: 1099,
    }),
    ["amount is 999, expected 1099"],
  );
});

test("a missing amount skips the amount comparison", () => {
  assert.deepEqual(
    validateStripePrice(PRICE, {
      interval: "monthly",
      currency: "eur",
      amount: null,
    }),
    [],
  );
});
