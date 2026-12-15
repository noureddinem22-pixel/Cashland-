import test from "node:test";
import assert from "node:assert/strict";
import { revenueReadiness } from "../lib/revenue/readiness.js";

const SECRET = "s".repeat(40);

test("empty env: manual setup is the fastest path with 3 steps", () => {
  const r = revenueReadiness({ env: {}, currencies: ["eur"] });
  assert.equal(r.payment.manualReady, false);
  assert.equal(r.payment.checkoutReady, false);
  assert.equal(r.fastestPath.path, "manual-setup");
  assert.deepEqual(r.fastestPath.steps, [
    "MANUAL_LICENSES=true",
    "BILLING_COOKIE_SECRET=<32+ chars>",
    "BILLING_SALES_EMAIL=<sales address>",
  ]);
  assert.equal(r.legal.ready, false);
  assert.equal(r.legal.present, 0);
});

test("manual configured: fastest path is manual with no steps", () => {
  const r = revenueReadiness({
    env: {
      MANUAL_LICENSES: "true",
      BILLING_COOKIE_SECRET: SECRET,
      BILLING_SALES_EMAIL: "sales@example.com",
    },
    currencies: ["eur"],
  });
  assert.equal(r.payment.manualReady, true);
  assert.equal(r.fastestPath.path, "manual");
  assert.deepEqual(r.fastestPath.steps, []);
});

test("online checkout ready when billing, secret, creds and a price exist", () => {
  const r = revenueReadiness({
    env: {
      BILLING_ENABLED: "true",
      BILLING_COOKIE_SECRET: SECRET,
      STRIPE_SECRET_KEY: "sk_test_x",
      STRIPE_PRICE_PRO_MONTHLY: "price_1",
    },
    currencies: ["eur"],
  });
  assert.equal(r.payment.checkoutReady, true);
  assert.equal(r.payment.manualReady, false);
  assert.equal(r.fastestPath.path, "checkout");
  assert.equal(r.coverage.sellable, 1);
});

test("legal readiness counts the six required values", () => {
  const partial = revenueReadiness({
    env: { LEGAL_ENTITY_NAME: "DAHKA", LEGAL_ENTITY_ADDRESS: "Paris" },
    currencies: ["eur"],
  });
  assert.equal(partial.legal.ready, false);
  assert.equal(partial.legal.present, 2);
  const full = revenueReadiness({
    env: {
      LEGAL_ENTITY_NAME: "a",
      LEGAL_ENTITY_ADDRESS: "b",
      LEGAL_CONTACT_EMAIL: "c",
      LEGAL_PUBLICATION_DIRECTOR: "d",
      LEGAL_HOST_NAME: "e",
      LEGAL_HOST_ADDRESS: "f",
    },
    currencies: ["eur"],
  });
  assert.equal(full.legal.ready, true);
});

test("polar uses POLAR_ACCESS_TOKEN for checkout readiness", () => {
  const r = revenueReadiness({
    env: {
      BILLING_PROVIDER: "polar",
      BILLING_ENABLED: "true",
      BILLING_COOKIE_SECRET: SECRET,
      POLAR_ACCESS_TOKEN: "polar_oat_x",
      POLAR_PRODUCT_PRO_MONTHLY: "prod_1",
    },
    currencies: ["eur"],
  });
  assert.equal(r.provider, "polar");
  assert.equal(r.payment.checkoutReady, true);
});
