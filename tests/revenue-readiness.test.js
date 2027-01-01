import test from "node:test";
import assert from "node:assert/strict";
import { generateManualKeyPair } from "../lib/billing/manual-license-v2.js";
import { revenueReadiness } from "../lib/revenue/readiness.js";

const SECRET = "s".repeat(40);
const LEGAL = {
  LEGAL_ENTITY_NAME: "DAHKA SAS",
  LEGAL_ENTITY_ADDRESS: "1 rue de la Paix, 75002 Paris",
  LEGAL_CONTACT_EMAIL: "contact@dahka.example",
  LEGAL_PUBLICATION_DIRECTOR: "N. Dahka",
  LEGAL_HOST_NAME: "Vercel Inc.",
  LEGAL_HOST_ADDRESS: "440 N Barranca Ave, Covina, CA",
  LEGAL_MEDIATOR_NAME: "Médiateur Exemple",
  LEGAL_MEDIATOR_ADDRESS: "1 rue Exemple, 75000 Paris",
  LEGAL_MEDIATOR_URL: "https://mediator.example.test",
};

test("empty env: manual setup is the fastest path with 3 steps", () => {
  const r = revenueReadiness({ env: {}, currencies: ["eur"] });
  assert.equal(r.payment.manualReady, false);
  assert.equal(r.payment.checkoutReady, false);
  assert.equal(r.fastestPath.path, "manual-setup");
  assert.deepEqual(r.fastestPath.steps, [
    "MANUAL_LICENSES=true",
    "BILLING_COOKIE_SECRET=<32+ chars> or MANUAL_LICENSE_PUBLIC_KEY=<ed25519 public key>",
    "LEGAL_MEDIATOR_NAME, LEGAL_MEDIATOR_ADDRESS and verified HTTPS LEGAL_MEDIATOR_URL for French consumer sales",
    "MANUAL_ORDER_URL=<https checkout> or BILLING_SALES_EMAIL=<sales address> or LEADS_WEBHOOK_URL with the six LEGAL_* values",
  ]);
  assert.equal(r.legal.ready, false);
  assert.equal(r.legal.present, 0);
});

test("manual configured: fastest path is manual with no steps", () => {
  const r = revenueReadiness({
    env: {
      ...LEGAL,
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

test("a public key makes manual setup ready without a secret", () => {
  const pair = generateManualKeyPair();
  const r = revenueReadiness({
    env: {
      ...LEGAL,
      MANUAL_LICENSES: "true",
      MANUAL_LICENSE_PUBLIC_KEY: pair.publicKey,
      BILLING_SALES_EMAIL: "sales@example.com",
    },
    currencies: ["eur"],
  });
  assert.equal(r.payment.manualReady, true);
  assert.equal(r.payment.publicKeyOk, true);
  assert.equal(r.payment.secretOk, false);
  assert.equal(r.fastestPath.path, "manual");
  assert.deepEqual(r.fastestPath.steps, []);
});

test("online checkout ready when billing, secret, creds and a price exist", () => {
  const r = revenueReadiness({
    env: {
      ...LEGAL,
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

test("a non-default currency product opens checkout readiness", () => {
  const r = revenueReadiness({
    env: {
      ...LEGAL,
      LEGAL_COUNTRY: "United States",
      BILLING_PROVIDER: "polar",
      BILLING_ENABLED: "true",
      BILLING_COOKIE_SECRET: SECRET,
      POLAR_ACCESS_TOKEN: "polar_oat_x",
      POLAR_PRODUCT_PRO_MONTHLY_USD: "prod_usd",
    },
    currencies: ["eur", "usd"],
  });
  assert.equal(r.payment.checkoutReady, true);
  assert.equal(r.fastestPath.path, "checkout");
  assert.equal(
    r.coverage.rows.find((row) => row.currency === "usd").sellable,
    true
  );
});

test("the full price book is reported outside the focus list", () => {
  const r = revenueReadiness({
    env: {
      ...LEGAL,
      BILLING_ENABLED: "true",
      BILLING_COOKIE_SECRET: SECRET,
      STRIPE_SECRET_KEY: "sk_test_x",
      STRIPE_PRICE_PRO_MONTHLY_CAD: "price_cad",
    },
    currencies: ["eur", "usd"],
  });
  assert.equal(r.payment.checkoutReady, true);
  assert.equal(r.coverage.sellable, 0);
  assert.equal(r.coverageAll.sellable, 1);
  assert.equal(r.coverageAll.total, 34);
  assert.equal(r.coverageAll.manualSellable, 34);
  assert.equal(
    r.coverageAll.rows.find((row) => row.currency === "cad").sellable,
    true
  );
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
      ...LEGAL,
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
  assert.equal(full.legal.consumerMediationReady, false);
});

test("French online checkout remains blocked until consumer mediation is configured", () => {
  const r = revenueReadiness({
    env: {
      BILLING_ENABLED: "true",
      BILLING_COOKIE_SECRET: SECRET,
      STRIPE_SECRET_KEY: "sk_test_x",
      STRIPE_PRICE_PRO_MONTHLY: "price_1",
    },
    currencies: ["eur"],
  });
  assert.equal(r.payment.checkoutReady, false);
  assert.equal(r.legal.consumerMediationRequired, true);
  assert.equal(r.legal.consumerMediationReady, false);
});

test("polar uses POLAR_ACCESS_TOKEN for checkout readiness", () => {
  const r = revenueReadiness({
    env: {
      ...LEGAL,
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

test("a manual order URL is a channel without a sales e-mail", () => {
  const r = revenueReadiness({
    env: {
      MANUAL_LICENSES: "true",
      BILLING_COOKIE_SECRET: SECRET,
      MANUAL_ORDER_URL: "https://pay.example.com/dahka-pro",
    },
    currencies: ["eur"],
  });
  assert.equal(r.payment.manualReady, true);
  assert.equal(r.fastestPath.path, "manual");
});

test("a missing private key replaces 'sell now' with the key generation step", () => {
  const pair = generateManualKeyPair();
  const r = revenueReadiness({
    env: {
      ...LEGAL,
      MANUAL_LICENSES: "true",
      MANUAL_LICENSE_PUBLIC_KEY: pair.publicKey,
      BILLING_SALES_EMAIL: "sales@example.com",
    },
    currencies: ["eur"],
    keyState: { present: false, matches: false, code: "MISSING_PRIVATE_KEY" },
  });
  assert.equal(r.payment.manualReady, true);
  assert.equal(r.fastestPath.path, "manual-key");
  assert.match(r.fastestPath.steps[0], /license:keygen/);
  assert.equal(r.manualKey.code, "MISSING_PRIVATE_KEY");
});

test("a mismatched private key asks for the matching key or a rotation", () => {
  const pair = generateManualKeyPair();
  const r = revenueReadiness({
    env: {
      ...LEGAL,
      MANUAL_LICENSES: "true",
      MANUAL_LICENSE_PUBLIC_KEY: pair.publicKey,
      BILLING_SALES_EMAIL: "sales@example.com",
    },
    currencies: ["eur"],
    keyState: { present: true, matches: false, code: "PAIR_MISMATCH" },
  });
  assert.equal(r.fastestPath.path, "manual-key");
  assert.match(r.fastestPath.steps[0], /does not match/);
});

test("a matching private key keeps the manual path actionable", () => {
  const pair = generateManualKeyPair();
  const r = revenueReadiness({
    env: {
      ...LEGAL,
      MANUAL_LICENSES: "true",
      MANUAL_LICENSE_PUBLIC_KEY: pair.publicKey,
      BILLING_SALES_EMAIL: "sales@example.com",
    },
    currencies: ["eur"],
    keyState: { present: true, matches: true, code: "PAIR_MATCH" },
  });
  assert.equal(r.fastestPath.path, "manual");
  assert.deepEqual(r.fastestPath.steps, []);
  assert.equal(r.manualKey.matches, true);
});

test("the funnel state is reported, and off by default", () => {
  const off = revenueReadiness({ env: {}, currencies: ["eur"] });
  assert.equal(off.funnel.enforcement, false);
  assert.equal(off.funnel.freeDailyMessages, 5);

  const on = revenueReadiness({
    env: {
      MANUAL_LICENSES: "true",
      BILLING_COOKIE_SECRET: SECRET,
      BILLING_SALES_EMAIL: "sales@example.com",
      BILLING_ENFORCEMENT: "true",
    },
    currencies: ["eur"],
  });
  assert.equal(on.funnel.enforcement, true);
});
