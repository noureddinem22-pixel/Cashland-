import test from "node:test";
import assert from "node:assert/strict";
import { getBillingConfig } from "../lib/billing/config.js";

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
