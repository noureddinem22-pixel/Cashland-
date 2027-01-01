import test from "node:test";
import assert from "node:assert/strict";
import {
  MARKET_WAVES,
  listMarkets,
  marketReadiness,
  planMarketLaunch,
} from "../lib/billing/markets.js";
import { PRICE_BOOK } from "../lib/billing/pricing.js";
import { generateManualKeyPair } from "../lib/billing/manual-license-v2.js";
import { buildFinancialFlow } from "../lib/revenue/flow.js";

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

const priceBookCurrencies = Object.keys(PRICE_BOOK.plans.pro.monthly);

test("every price-book currency has exactly one market gate", () => {
  const markets = listMarkets();
  assert.equal(markets.length, priceBookCurrencies.length);
  assert.deepEqual(
    markets.map((entry) => entry.currency).sort(),
    [...priceBookCurrencies].sort(),
  );
  assert.equal(new Set(markets.map((entry) => entry.currency)).size, markets.length);
  assert.deepEqual(
    [...new Set(markets.map((entry) => entry.wave))].sort(),
    MARKET_WAVES.map((wave) => wave.wave),
  );
  for (const market of markets) {
    assert.ok(market.primaryCountry, market.currency);
    assert.ok(market.taxNote.length > 10, market.currency);
    assert.ok(market.monthlyAmount > 0 && market.yearlyAmount > 0, market.currency);
  }
});

test("an unconfigured market fails closed with the exact missing keys", () => {
  const market = marketReadiness({ env: {}, currency: "usd" });
  assert.equal(market.status, "prepared");
  assert.equal(market.chargeableNow, false);
  assert.deepEqual(
    market.blockers.map((blocker) => blocker.code),
    [
      "LEGAL_NOT_CONFIGURED",
      "CONSUMER_MEDIATOR_NOT_CONFIGURED",
      "PROVIDER_PRICE_MISSING",
    ],
  );
  assert.deepEqual(market.missingKeys, [
    "STRIPE_PRICE_PRO_MONTHLY_USD",
    "STRIPE_PRICE_PRO_YEARLY_USD",
  ]);
  assert.ok(market.steps.some((step) => step.includes("stripe:setup")));
  assert.ok(market.steps.some((step) => step.includes("pricing:coverage")));
  assert.ok(market.steps.some((step) => step.includes("billing:preflight")));
});

test("a provider price plus legal identity opens the checkout gate", () => {
  const market = marketReadiness({
    env: {
      ...LEGAL,
      STRIPE_PRICE_PRO_MONTHLY: "price_monthly",
      STRIPE_PRICE_PRO_YEARLY: "price_yearly",
    },
    currency: "eur",
  });
  assert.equal(market.status, "checkout");
  assert.equal(market.chargeableNow, true);
  assert.deepEqual(market.blockers, []);
  assert.deepEqual(market.providerKeys, {
    monthly: "STRIPE_PRICE_PRO_MONTHLY",
    yearly: "STRIPE_PRICE_PRO_YEARLY",
  });
});

test("a French provider price is not launch-ready without consumer mediator details", () => {
  const market = marketReadiness({
    env: {
      LEGAL_ENTITY_NAME: "DAHKA SAS",
      LEGAL_ENTITY_ADDRESS: "1 rue de la Paix, 75002 Paris",
      LEGAL_CONTACT_EMAIL: "contact@dahka.example",
      LEGAL_PUBLICATION_DIRECTOR: "N. Dahka",
      LEGAL_HOST_NAME: "Vercel Inc.",
      LEGAL_HOST_ADDRESS: "440 N Barranca Ave, Covina, CA",
      STRIPE_PRICE_PRO_MONTHLY: "price_monthly",
      STRIPE_PRICE_PRO_YEARLY: "price_yearly",
    },
    currency: "eur",
  });
  assert.equal(market.status, "prepared");
  assert.equal(market.chargeableNow, false);
  assert.equal(market.readyOnActiveChannel, false);
  assert.ok(
    market.blockers.some(
      (blocker) => blocker.code === "CONSUMER_MEDIATOR_NOT_CONFIGURED",
    ),
  );
});

test("manual licences stay prepared until legal identity and mediation are configured", () => {
  const { publicKey } = generateManualKeyPair();
  const market = marketReadiness({
    env: {
      MANUAL_LICENSES: "true",
      MANUAL_LICENSE_PUBLIC_KEY: publicKey,
      BILLING_SALES_EMAIL: "sales@dahka.example",
    },
    currency: "dzd",
  });
  assert.equal(market.status, "prepared");
  assert.equal(market.manualLive, false);
  assert.equal(market.chargeableNow, false);
  assert.ok(market.blockers.some((blocker) => blocker.code === "LEGAL_NOT_CONFIGURED"));
  assert.ok(
    market.blockers.some(
      (blocker) => blocker.code === "CONSUMER_MEDIATOR_NOT_CONFIGURED",
    ),
  );
});

test("plan is deterministic, covers 34 markets and never reports revenue", () => {
  const first = planMarketLaunch({ env: {} });
  const second = planMarketLaunch({ env: {} });
  assert.deepEqual(first, second);
  assert.equal(first.summary.total, 34);
  assert.equal(first.summary.prepared, 34);
  assert.equal(first.summary.chargeable, 0);
  assert.equal(first.summary.strictReady, 0);
  assert.equal(first.firstMarket, null);
  assert.equal(first.provenRevenueCents, 0);
  assert.equal(first.summary.legalConfigured, false);
  assert.equal(first.byWave.length, MARKET_WAVES.length);
});

test("one live market becomes the first market", () => {
  const plan = planMarketLaunch({
    env: {
      ...LEGAL,
      STRIPE_PRICE_PRO_MONTHLY: "price_monthly",
      STRIPE_PRICE_PRO_YEARLY: "price_yearly",
    },
  });
  assert.equal(plan.summary.checkout, 1);
  assert.equal(plan.summary.strictReady, 1);
  assert.equal(plan.firstMarket, "eur");
  assert.equal(plan.summary.legalConfigured, true);
});

test("a manual key that cannot be issued blocks every manual market", () => {
  const { publicKey } = generateManualKeyPair();
  const env = {
    MANUAL_LICENSES: "true",
    MANUAL_LICENSE_PUBLIC_KEY: publicKey,
    BILLING_SALES_EMAIL: "sales@dahka.example",
  };
  const keyState = { present: false, matches: false, code: "MISSING_PRIVATE_KEY" };
  const plan = planMarketLaunch({ env, keyState });
  assert.equal(plan.manualIssueBlocked, true);
  assert.equal(plan.firstMarket, null);
  // A price and an order link are not a sale: without a key that can sign, no
  // licence can be issued, so the market is prepared, not chargeable.
  assert.equal(plan.summary.chargeable, 0);
  assert.equal(plan.summary.manual, 0);
  assert.equal(plan.summary.prepared, 34);
  const eur = plan.markets.find((market) => market.currency === "eur");
  assert.equal(eur.status, "prepared");
  assert.equal(eur.chargeableNow, false);
  assert.ok(
    eur.blockers.some(
      (blocker) => blocker.code === "MANUAL_KEY_UNUSABLE" && blocker.channel === "manual",
    ),
  );
});

test("market:launch and revenue:flow agree when the key cannot sign", () => {
  const { publicKey } = generateManualKeyPair();
  const env = {
    MANUAL_LICENSES: "true",
    MANUAL_LICENSE_PUBLIC_KEY: publicKey,
    BILLING_SALES_EMAIL: "sales@dahka.example",
  };
  const keyState = { present: false, matches: false, code: "MISSING_PRIVATE_KEY" };
  const plan = planMarketLaunch({ env, keyState });
  const flow = buildFinancialFlow({ env, keyState });
  // Two tools answering "can I charge today?" must not disagree.
  assert.equal(plan.summary.chargeable, flow.summary.manual);
  assert.equal(plan.summary.prepared, flow.summary.prepared);
  assert.equal(flow.summary.manual, 0);
});

test("an unknown currency is refused instead of guessed", () => {
  assert.throws(
    () => marketReadiness({ env: {}, currency: "xxx" }),
    /unknown market currency/,
  );
  assert.throws(
    () => planMarketLaunch({ env: {}, currencies: ["xxx"] }),
    /unknown market currency/,
  );
});

test("a currency subset keeps the wave order", () => {
  const plan = planMarketLaunch({ env: {}, currencies: ["dzd", "eur", "usd"] });
  assert.deepEqual(
    plan.markets.map((market) => market.currency),
    ["eur", "usd", "dzd"],
  );
  assert.deepEqual(
    plan.markets.map((market) => market.wave),
    [1, 2, 4],
  );
});

test("a manual-only launch is ready without a provider price", () => {
  const { publicKey } = generateManualKeyPair();
  const plan = planMarketLaunch({
    env: {
      ...LEGAL,
      MANUAL_LICENSES: "true",
      MANUAL_LICENSE_PUBLIC_KEY: publicKey,
      BILLING_SALES_EMAIL: "sales@dahka.example",
    },
    keyState: { present: true, matches: true },
  });
  assert.equal(plan.summary.manual, 34);
  assert.equal(plan.summary.strictReady, 34);
  assert.equal(plan.firstMarket, "eur");
  const eur = plan.markets.find((market) => market.currency === "eur");
  assert.equal(eur.activeChannel, "manual");
  assert.equal(eur.readyOnActiveChannel, true);
  // The missing provider price still explains why online checkout is closed.
  assert.deepEqual(
    eur.blockers.map((blocker) => `${blocker.code}:${blocker.channel}`),
    ["PROVIDER_PRICE_MISSING:online"],
  );
});

test("the legal blocker still stops a manual market", () => {
  const { publicKey } = generateManualKeyPair();
  const plan = planMarketLaunch({
    env: {
      MANUAL_LICENSES: "true",
      MANUAL_LICENSE_PUBLIC_KEY: publicKey,
      BILLING_SALES_EMAIL: "sales@dahka.example",
    },
    keyState: { present: true, matches: true },
  });
  assert.equal(plan.summary.strictReady, 0);
  assert.equal(plan.firstMarket, null);
  const eur = plan.markets.find((market) => market.currency === "eur");
  assert.equal(eur.activeChannel, "manual");
  assert.equal(eur.readyOnActiveChannel, false);
  assert.deepEqual(
    eur.blockers.map((blocker) => `${blocker.code}:${blocker.channel}`),
    ["LEGAL_NOT_CONFIGURED:any", "PROVIDER_PRICE_MISSING:online"],
  );
});
