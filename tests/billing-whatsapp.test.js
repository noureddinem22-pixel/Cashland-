import test from "node:test";
import assert from "node:assert/strict";
import { getBillingConfig } from "../lib/billing/config.js";

test("BILLING_WHATSAPP_NUMBER keeps an international number as digits", () => {
  assert.equal(
    getBillingConfig({ BILLING_WHATSAPP_NUMBER: "+213 555 12 34 56" }).whatsapp,
    "213555123456",
  );
  assert.equal(
    getBillingConfig({ BILLING_WHATSAPP_NUMBER: "0033655123456" }).whatsapp,
    "33655123456",
  );
});

test("BILLING_WHATSAPP_NUMBER rejects values wa.me cannot use", () => {
  for (const value of ["", "   ", "123", "not a number", "0123456789", "1234567890123456"]) {
    assert.equal(
      getBillingConfig({ BILLING_WHATSAPP_NUMBER: value }).whatsapp,
      "",
      `expected "${value}" to be rejected`,
    );
  }
});

test("BILLING_WHATSAPP_NUMBER is empty when unset", () => {
  assert.equal(getBillingConfig({}).whatsapp, "");
});
