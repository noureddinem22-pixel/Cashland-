import test from "node:test";
import assert from "node:assert/strict";
import {
  getBillingConfig,
  resolveManualOrderUrl,
} from "../lib/billing/config.js";

test("MANUAL_ORDER_URL accepts an https order page", () => {
  const config = getBillingConfig({
    MANUAL_ORDER_URL: "https://shop.example.com/products/dahka-pro",
  });
  assert.equal(config.orderUrl, "https://shop.example.com/products/dahka-pro");
});

test("MANUAL_ORDER_URL rejects non-https and malformed values", () => {
  assert.equal(getBillingConfig({ MANUAL_ORDER_URL: "http://shop.example.com" }).orderUrl, "");
  assert.equal(getBillingConfig({ MANUAL_ORDER_URL: "javascript:alert(1)" }).orderUrl, "");
  assert.equal(getBillingConfig({ MANUAL_ORDER_URL: "not a url" }).orderUrl, "");
});

test("MANUAL_ORDER_URL is empty when unset or blank", () => {
  assert.equal(getBillingConfig({}).orderUrl, "");
  assert.equal(getBillingConfig({ MANUAL_ORDER_URL: "   " }).orderUrl, "");
});

test("per-currency order pages are parsed, validated and counted as a channel", () => {
  const config = getBillingConfig({
    MANUAL_ORDER_URL_AED: "https://pay.example.com/ae",
    MANUAL_ORDER_URL_DZD: "https://pay.example.com/dz",
    MANUAL_ORDER_URL_USD: "http://insecure.example.com",
    MANUAL_ORDER_URL_XYZ: "https://pay.example.com/unknown",
  });
  assert.deepEqual(config.orderUrls, {
    aed: "https://pay.example.com/ae",
    dzd: "https://pay.example.com/dz",
  });
  assert.equal(config.orderUrl, "");
  assert.equal(config.manualOrderConfigured, true);
});

test("resolveManualOrderUrl prefers the market link and falls back to the base URL", () => {
  const config = getBillingConfig({
    MANUAL_ORDER_URL: "https://pay.example.com/base",
    MANUAL_ORDER_URL_AED: "https://pay.example.com/ae",
  });
  assert.equal(resolveManualOrderUrl(config, "aed"), "https://pay.example.com/ae");
  assert.equal(resolveManualOrderUrl(config, "AED"), "https://pay.example.com/ae");
  assert.equal(resolveManualOrderUrl(config, "usd"), "https://pay.example.com/base");
  assert.equal(resolveManualOrderUrl(config, "not-a-currency"), "https://pay.example.com/base");
});

test("resolveManualOrderUrl returns an empty string without any configured page", () => {
  const config = getBillingConfig({});
  assert.equal(resolveManualOrderUrl(config, "eur"), "");
  assert.equal(config.manualOrderConfigured, false);
});
