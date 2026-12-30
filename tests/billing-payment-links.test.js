import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPaymentLinkEnv,
  validatePaymentLink,
} from "../lib/billing/payment-links.js";

test("a known HTTPS payment page validates", () => {
  const result = validatePaymentLink("https://www.paypal.com/paypalme/dahka/9EUR");
  assert.equal(result.ok, true);
  assert.equal(result.known, true);
  assert.equal(result.host, "www.paypal.com");
});

test("non-HTTPS, malformed and empty links are rejected", () => {
  assert.equal(validatePaymentLink("http://paypal.me/x").code, "HTTPS_REQUIRED");
  assert.equal(validatePaymentLink("not a url").code, "INVALID_URL");
  assert.equal(validatePaymentLink("").code, "EMPTY");
  assert.equal(validatePaymentLink("https://localhost").code, "INVALID_HOST");
});

test("an unknown host is allowed but flagged as unknown", () => {
  const result = validatePaymentLink("https://pay.example.com/checkout");
  assert.equal(result.ok, true);
  assert.equal(result.known, false);
});

test("env block maps per-currency links and sets the default as base", () => {
  const result = buildPaymentLinkEnv({
    links: {
      EUR: "https://buy.stripe.com/eur_link",
      USD: "https://buy.stripe.com/usd_link",
      DZD: "https://paypal.me/dahka/1499DZD",
    },
    defaultCurrency: "eur",
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.lines, [
    "MANUAL_ORDER_URL=https://buy.stripe.com/eur_link",
    "MANUAL_ORDER_URL_EUR=https://buy.stripe.com/eur_link",
    "MANUAL_ORDER_URL_USD=https://buy.stripe.com/usd_link",
    "MANUAL_ORDER_URL_DZD=https://paypal.me/dahka/1499DZD",
  ]);
});

test("an unknown currency or invalid URL is reported, not emitted", () => {
  const result = buildPaymentLinkEnv({
    links: { XYZ: "https://buy.stripe.com/x", USD: "http://insecure" },
    defaultCurrency: "eur",
  });
  assert.equal(result.ok, false);
  assert.deepEqual(result.lines, []);
  const codes = result.errors.map((e) => e.code);
  assert.ok(codes.includes("UNKNOWN_CURRENCY"));
  assert.ok(codes.includes("HTTPS_REQUIRED"));
});

test("a missing default link omits the base MANUAL_ORDER_URL", () => {
  const result = buildPaymentLinkEnv({
    links: { USD: "https://buy.stripe.com/usd_link" },
    defaultCurrency: "eur",
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.lines, [
    "MANUAL_ORDER_URL_USD=https://buy.stripe.com/usd_link",
  ]);
});
