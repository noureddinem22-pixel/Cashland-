import test from "node:test";
import assert from "node:assert/strict";
import { generateManualKeyPair } from "../lib/billing/manual-license-v2.js";
import { CURRENCY_STATUS, buildFinancialFlow } from "../lib/revenue/flow.js";

const SECRET = "f".repeat(40);
const STATUSES = new Set(Object.values(CURRENCY_STATUS));

test("empty env: every currency is prepared and the path is blocked", () => {
  const flow = buildFinancialFlow({ env: {}, now: () => "2026-01-01T00:00:00.000Z" });

  assert.equal(flow.generatedAt, "2026-01-01T00:00:00.000Z");
  assert.equal(flow.summary.totalCurrencies, 34);
  assert.equal(flow.summary.checkout, 0);
  assert.equal(flow.summary.manual, 0);
  assert.equal(flow.summary.prepared, 34);
  assert.equal(flow.summary.blocked, 0);
  assert.equal(flow.summary.sellableCurrencies, 0);
  assert.equal(flow.summary.revenuePath, "blocked");
  assert.equal(flow.summary.provenRevenue.state, "unmeasured");
  assert.equal(flow.summary.provenRevenueCents, null);

  for (const row of flow.currencies) {
    assert.ok(STATUSES.has(row.status), `unknown status ${row.status}`);
    assert.equal(row.status, CURRENCY_STATUS.PREPARED);
    assert.equal(row.sellable, false);
    assert.ok(row.nextAction.length > 0);
  }

  const codes = flow.blockers.map((b) => b.code);
  assert.ok(codes.includes("LEGAL_NOT_CONFIGURED"));
  assert.ok(codes.includes("CHECKOUT_NOT_CONFIGURED"));
  const checkout = flow.blockers.find((b) => b.code === "CHECKOUT_NOT_CONFIGURED");
  assert.equal(checkout.severity, "blocker");
  assert.equal(flow.manualIssueBlocked, false);
});

test("manual path live (no operator key state): every currency is manual-sellable", () => {
  const flow = buildFinancialFlow({
    env: {
      MANUAL_LICENSES: "true",
      BILLING_COOKIE_SECRET: SECRET,
      BILLING_SALES_EMAIL: "sales@example.com",
    },
  });

  assert.equal(flow.summary.manual, 34);
  assert.equal(flow.summary.sellableCurrencies, 34);
  assert.equal(flow.summary.revenuePath, "manual");
  assert.equal(flow.manualIssueBlocked, false);

  const codes = flow.blockers.map((b) => b.code);
  assert.ok(codes.includes("LEGAL_NOT_CONFIGURED"));
  assert.ok(!codes.includes("MISSING_PRIVATE_KEY"));
  const checkout = flow.blockers.find((b) => b.code === "CHECKOUT_NOT_CONFIGURED");
  assert.equal(checkout.severity, "warning");
});

test("a missing operator private key downgrades the manual path to prepared", () => {
  const flow = buildFinancialFlow({
    env: {
      MANUAL_LICENSES: "true",
      BILLING_COOKIE_SECRET: SECRET,
      BILLING_SALES_EMAIL: "sales@example.com",
    },
    keyState: { present: false, matches: false, code: "MISSING_PRIVATE_KEY" },
  });

  assert.equal(flow.manualIssueBlocked, true);
  assert.equal(flow.summary.manual, 0);
  assert.equal(flow.summary.prepared, 34);
  assert.equal(flow.summary.revenuePath, "blocked");
  const codes = flow.blockers.map((b) => b.code);
  assert.ok(codes.includes("MISSING_PRIVATE_KEY"));
});

test("an Ed25519 public key with a matching private key keeps the manual path live", () => {
  const pair = generateManualKeyPair();
  const flow = buildFinancialFlow({
    env: {
      MANUAL_LICENSES: "true",
      MANUAL_LICENSE_PUBLIC_KEY: pair.publicKey,
      BILLING_SALES_EMAIL: "sales@example.com",
    },
    keyState: { present: true, matches: true, code: "PAIR_MATCH" },
  });

  assert.equal(flow.manualIssueBlocked, false);
  assert.equal(flow.summary.manual, 34);
  assert.equal(flow.summary.revenuePath, "manual");
});

test("a configured Stripe price opens checkout for its own currency only", () => {
  const flow = buildFinancialFlow({
    env: {
      BILLING_ENABLED: "true",
      STRIPE_SECRET_KEY: "sk_test_123",
      STRIPE_PRICE_PRO_MONTHLY: "price_monthly",
      BILLING_COOKIE_SECRET: SECRET,
    },
  });

  const eur = flow.currencies.find((r) => r.currency === "eur");
  const usd = flow.currencies.find((r) => r.currency === "usd");
  assert.equal(eur.status, CURRENCY_STATUS.CHECKOUT);
  assert.equal(eur.sellable, true);
  assert.equal(usd.status, CURRENCY_STATUS.PREPARED);
  assert.equal(usd.sellable, false);
  assert.equal(flow.summary.checkout, 1);
  assert.equal(flow.summary.revenuePath, "checkout");
});

test("currency labels honour the price book's minor units", () => {
  const flow = buildFinancialFlow({ env: {} });
  const kwd = flow.currencies.find((r) => r.currency === "kwd");
  assert.equal(kwd.monthlyAmount, 3500);
  assert.equal(kwd.yearlyAmount, 35000);
  assert.match(kwd.monthlyLabel, /KWD/);
});

test("applications map each monetization channel to its readiness gate", () => {
  const flow = buildFinancialFlow({
    env: {
      MANUAL_LICENSES: "true",
      BILLING_COOKIE_SECRET: SECRET,
      BILLING_SALES_EMAIL: "sales@example.com",
      BILLING_ENFORCEMENT: "true",
    },
  });

  const byId = Object.fromEntries(flow.applications.map((a) => [a.id, a]));
  assert.equal(byId.digitalFactory.status, "ready"); // licence, manual live
  assert.equal(byId.auraCapital.status, "ready"); // freemium, funnel on
  assert.equal(byId.repair.status, "prepared"); // quote, no leads/legal
  assert.equal(byId.dreamingMarketplace.status, "prepared"); // commission, no feed
  assert.equal(flow.applicationsReady, 2);
});

test("an unusable manual key downgrades the licence channel, like the currency table", () => {
  const flow = buildFinancialFlow({
    env: {
      MANUAL_LICENSES: "true",
      BILLING_COOKIE_SECRET: SECRET,
      BILLING_SALES_EMAIL: "sales@example.com",
      BILLING_ENFORCEMENT: "true",
    },
    keyState: { present: false, matches: false, code: "MISSING_PRIVATE_KEY" },
  });
  const digital = flow.applications.find((app) => app.id === "digitalFactory");
  assert.equal(digital.status, "prepared");
  assert.equal(digital.blockedBy, "MANUAL_KEY_UNUSABLE");
  assert.equal(flow.applicationsReady, 1);
  assert.equal(flow.summary.manual, 0);
});

test("fastest path is forwarded from the readiness report", () => {
  const flow = buildFinancialFlow({ env: {} });
  assert.equal(flow.fastestPath.path, "manual-setup");
  assert.ok(Array.isArray(flow.fastestPath.steps));
});
