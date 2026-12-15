import test from "node:test";
import assert from "node:assert/strict";
import {
  expectedPolarInterval,
  validatePolarProduct,
} from "../lib/billing/polar-price-check.js";

const PRODUCT = Object.freeze({
  is_recurring: true,
  is_archived: false,
  prices: [
    {
      type: "recurring",
      price_amount: 999,
      price_currency: "eur",
      recurring_interval: "month",
    },
  ],
});

test("a matching recurring Polar product has no errors", () => {
  assert.deepEqual(
    validatePolarProduct(PRODUCT, {
      interval: "monthly",
      currency: "eur",
      amount: 999,
    }),
    [],
  );
});

test("Polar interval mapping covers monthly and yearly", () => {
  assert.equal(expectedPolarInterval("monthly"), "month");
  assert.equal(expectedPolarInterval("yearly"), "year");
  assert.equal(expectedPolarInterval("weekly"), "");
});

test("product-level recurring metadata is accepted", () => {
  const product = {
    is_recurring: true,
    recurring_interval: "year",
    prices: [{ price_amount: 9900, price_currency: "EUR" }],
  };
  assert.deepEqual(
    validatePolarProduct(product, {
      interval: "yearly",
      currency: "eur",
      amount: 9900,
    }),
    [],
  );
});

test("archived, one-off, wrong interval, currency and amount are rejected", () => {
  assert.deepEqual(
    validatePolarProduct(
      { ...PRODUCT, is_archived: true },
      { interval: "monthly", currency: "eur", amount: 999 },
    ),
    ["product is archived"],
  );
  assert.deepEqual(
    validatePolarProduct(
      { ...PRODUCT, is_recurring: false },
      { interval: "monthly", currency: "eur", amount: 999 },
    ),
    ["product is not recurring"],
  );
  assert.deepEqual(
    validatePolarProduct(PRODUCT, {
      interval: "yearly",
      currency: "eur",
      amount: 999,
    }),
    ["recurring interval is month, expected year"],
  );
  assert.deepEqual(
    validatePolarProduct(PRODUCT, {
      interval: "monthly",
      currency: "usd",
      amount: 999,
    }),
    ["currency usd not found in product prices"],
  );
  assert.deepEqual(
    validatePolarProduct(PRODUCT, {
      interval: "monthly",
      currency: "eur",
      amount: 1099,
    }),
    ["amount is 999, expected 1099"],
  );
});

test("a missing amount skips the amount comparison", () => {
  assert.deepEqual(
    validatePolarProduct(PRODUCT, {
      interval: "monthly",
      currency: "eur",
      amount: null,
    }),
    [],
  );
});

test("an unreadable product is rejected", () => {
  assert.deepEqual(validatePolarProduct(null, { interval: "monthly" }), [
    "product is unreadable",
  ]);
});
