import test from "node:test";
import assert from "node:assert/strict";

import { API_PRODUCTS } from "../lib/api-products/registry.js";
import { APPS, APP_SLUGS } from "../lib/apps/registry.js";
import { runApp } from "../lib/apps/run.js";
import { getAppMessages } from "../lib/apps/messages.js";
import { buildAppRevenue } from "../lib/apps/monetization.js";
import {
  APP_CHANNELS,
  APP_REVENUE_MODELS,
  appValueUnits,
  getAppRevenueModel,
} from "../lib/apps/revenue-model.js";
import { getServiceOffer } from "../lib/services/offers.js";

const LEGAL_ENV = {
  LEGAL_ENTITY_NAME: "DAHKA",
  LEGAL_ENTITY_ADDRESS: "1 rue de Test, 75001 Paris",
  LEGAL_CONTACT_EMAIL: "contact@dahka.fr",
  LEGAL_PUBLICATION_DIRECTOR: "A. Test",
  LEGAL_HOST_NAME: "Vercel",
  LEGAL_HOST_ADDRESS: "440 N Barranca Ave, Covina, CA",
};

const READY_ENV = {
  ...LEGAL_ENV,
  DATABASE_URL: "postgres://example.test/dahka",
  LEADS_WEBHOOK_URL: "https://hooks.example.test/leads",
  CLIC_DINO_FEED_URL: "https://feed.example.test/products.json",
};

function defaultsOf(app) {
  return Object.fromEntries(app.fields.map((field) => [field.name, field.defaultValue]));
}

function bySlug(report, slug) {
  const app = report.apps.find((entry) => entry.slug === slug);
  assert.ok(app, `${slug} missing from the report`);
  return app;
}

test("every application declares exactly one revenue model", () => {
  assert.equal(Object.keys(APP_REVENUE_MODELS).length, APP_SLUGS.length);
  for (const slug of APP_SLUGS) {
    const model = getAppRevenueModel(slug);
    assert.ok(model, `${slug} has no revenue model`);
    assert.ok(model.channels.length > 0, `${slug} has no channel`);
    assert.ok(String(model.valueUnit).length > 2, `${slug} has no value unit`);
  }
  for (const slug of Object.keys(APP_REVENUE_MODELS)) {
    assert.ok(APP_SLUGS.includes(slug), `${slug} is not in the registry`);
  }
  assert.equal(getAppRevenueModel("unknown-app"), null);
});

test("channels are known, unique per application and labelled in both locales", () => {
  for (const slug of APP_SLUGS) {
    const model = getAppRevenueModel(slug);
    assert.equal(new Set(model.channels).size, model.channels.length, `${slug} duplicates`);
    for (const channel of model.channels) {
      assert.ok(APP_CHANNELS.includes(channel), `${slug} channel ${channel}`);
      for (const locale of ["fr", "en"]) {
        const copy = getAppMessages(locale);
        assert.ok(copy.channels[channel], `${locale}.channels.${channel}`);
      }
    }
    for (const locale of ["fr", "en"]) {
      const label = getAppMessages(locale).valueUnits[model.valueUnit];
      assert.ok(label, `${locale}.valueUnits.${model.valueUnit}`);
    }
  }
});

test("the paid API product covers the whole registry", () => {
  const product = API_PRODUCTS.apps;
  assert.equal(product.path, "/api/apps");
  assert.ok(product.quotas.pro > 0);
  assert.ok(product.quotas.business > product.quotas.pro);
  for (const slug of APP_SLUGS) {
    assert.ok(
      getAppRevenueModel(slug).channels.includes("usage"),
      `${slug} is not reachable through the metered API`,
    );
  }
});

test("a quote channel borrows the real service offer prices and invents none", () => {
  const report = buildAppRevenue({
    env: { ...LEGAL_ENV, LEADS_WEBHOOK_URL: "https://hooks.example.test/leads" },
  });
  let quoted = 0;
  for (const slug of APP_SLUGS) {
    const model = getAppRevenueModel(slug);
    if (!model.offer) continue;
    const offer = getServiceOffer(model.offer);
    assert.ok(offer, `${slug} points at an unknown service offer ${model.offer}`);
    const channel = bySlug(report, slug).channels.find((entry) => entry.id === "quote");
    assert.equal(channel.status, "live");
    assert.equal(channel.quote.offerId, offer.id);
    assert.equal(channel.quote.cadence, offer.cadence);
    assert.deepEqual(
      channel.quote.prices.map((price) => [price.currency, price.amountCents]),
      Object.entries(offer.referencePrices),
    );
    for (const price of channel.quote.prices) {
      assert.ok(price.label.length > 0, `${slug} ${price.currency} has no label`);
    }
    quoted += 1;
  }
  assert.ok(quoted >= 6, "most applications must lead to a real service quote");
});

test("value units are read from the real engine output", () => {
  const expected = {
    "clic-dino": 2,
    "nexus-business-ai": 1,
    "nexus-repair-ai": 1,
    "boalem-ai": 1,
    "dzirigpt-infinity": 1,
    "aura-automation-hub": 3,
    "dahka-os": 3,
    dreaming: 1,
    "dahka-fin-log": 3,
    innovatepro: 1,
    proofflow: 4,
    projectflow: 3,
  };
  for (const app of APPS) {
    const result = runApp(app.slug, defaultsOf(app)).result;
    assert.equal(
      appValueUnits(app.slug, result),
      expected[app.slug],
      `${app.slug} value unit`,
    );
  }
  const portfolio = runApp("innovatepro", {
    mode: "portfolio",
    ideas: [
      { title: "A", impact: 4, effort: 2, risk: 2, confidence: 4, strategicFit: 5 },
      { title: "B", impact: 3, effort: 3, risk: 3, confidence: 3, strategicFit: 3 },
    ],
  }).result;
  assert.equal(portfolio.ideaCount, 2);
  assert.equal(appValueUnits("innovatepro", portfolio), 2);
});

test("an unusable result yields null instead of an invented volume", () => {
  assert.equal(appValueUnits("dreaming", {}), null);
  assert.equal(appValueUnits("projectflow", null), null);
  assert.equal(appValueUnits("projectflow", []), null);
  assert.equal(appValueUnits("clic-dino", { count: -2 }), null);
  assert.equal(appValueUnits("clic-dino", { count: "not-a-number" }), null);
  assert.equal(appValueUnits("unknown-app", { count: 3 }), null);
});

test("with nothing configured every application is prepared and names its blocker", () => {
  const report = buildAppRevenue({ env: {} });
  assert.equal(report.apps.length, APP_SLUGS.length);
  assert.equal(report.summary.apps, APP_SLUGS.length);
  assert.equal(report.summary.live, 0);
  assert.equal(report.summary.prepared, APP_SLUGS.length);
  assert.equal(report.summary.metering, "none");
  assert.equal(report.summary.payment.totalCurrencies, 34);
  assert.equal(report.summary.quotedCurrencies.join(","), "DZD,EUR,USD");
  for (const app of report.apps) {
    assert.equal(app.status, "prepared");
    assert.deepEqual(app.liveChannels, []);
    assert.ok(app.blockedBy, `${app.slug} has no blocker`);
    assert.ok(app.nextAction.length > 20, `${app.slug} has no next action`);
  }
  assert.deepEqual(report.attribution, {
    perApp: false,
    state: "unmeasured",
    reason: "NO_PER_APP_ATTRIBUTION",
    netMinor: null,
  });
});

test("a configured environment opens each channel and names the real meter", () => {
  const report = buildAppRevenue({ env: READY_ENV });
  assert.equal(report.summary.live, APP_SLUGS.length);
  assert.equal(report.summary.prepared, 0);
  assert.equal(report.summary.metering, "postgres");
  assert.equal(report.summary.byChannel.usage.live, APP_SLUGS.length);
  assert.equal(report.summary.byChannel.commission.live, 1);
  assert.ok(report.summary.byChannel.quote.live >= 6);
  assert.deepEqual(bySlug(report, "clic-dino").liveChannels, ["commission", "usage"]);
  assert.equal(bySlug(report, "dreaming").blockedBy, null);
  assert.equal(bySlug(report, "dreaming").nextAction, null);
  const usage = bySlug(report, "dreaming").channels.find((entry) => entry.id === "usage");
  assert.equal(usage.metering, "postgres");
  assert.equal(usage.usage.path, "/api/apps");
});

test("a database alone opens the API but never the quote channel", () => {
  const report = buildAppRevenue({ env: { DATABASE_URL: READY_ENV.DATABASE_URL } });
  const app = bySlug(report, "nexus-repair-ai");
  assert.deepEqual(app.liveChannels, ["usage"]);
  const quote = app.channels.find((entry) => entry.id === "quote");
  assert.equal(quote.status, "prepared");
  assert.equal(quote.blockedBy, "LEADS_NOT_CONFIGURED");
  const usage = app.channels.find((entry) => entry.id === "usage");
  assert.equal(usage.status, "live");
  assert.equal(usage.blockedBy, null);
});

test("a quote channel without legal identity reports the legal blocker", () => {
  const report = buildAppRevenue({
    env: { LEADS_WEBHOOK_URL: "https://hooks.example.test/leads" },
  });
  const quote = bySlug(report, "nexus-repair-ai").channels.find(
    (entry) => entry.id === "quote",
  );
  assert.equal(quote.status, "prepared");
  assert.equal(quote.blockedBy, "LEGAL_NOT_CONFIGURED");
});

test("a configured but unreachable database degrades the API channel", () => {
  const env = { DATABASE_URL: "postgres://example.test/dahka" };
  const report = buildAppRevenue({ env, storeReachable: false });
  assert.equal(report.summary.storeReachable, false);
  assert.equal(report.summary.live, 0);
  assert.equal(report.summary.degraded, APP_SLUGS.length);
  const usage = bySlug(report, "dreaming").channels.find((entry) => entry.id === "usage");
  assert.equal(usage.status, "degraded");
  assert.equal(usage.blockedBy, "ACCOUNTS_UNREACHABLE");
  assert.equal(usage.reachable, false);
  assert.equal(bySlug(report, "dreaming").status, "degraded");
  assert.equal(bySlug(report, "dreaming").blockedBy, "ACCOUNTS_UNREACHABLE");
});

test("a reachable database keeps the API channel open and says it was probed", () => {
  const env = { DATABASE_URL: "postgres://example.test/dahka" };
  const report = buildAppRevenue({ env, storeReachable: true });
  assert.equal(report.summary.storeReachable, true);
  assert.equal(report.summary.live, APP_SLUGS.length);
  const usage = bySlug(report, "dreaming").channels.find((entry) => entry.id === "usage");
  assert.equal(usage.status, "live");
  assert.equal(usage.reachable, true);
});

test("an unprobed run never claims the database was verified", () => {
  const report = buildAppRevenue({ env: { DATABASE_URL: "postgres://example.test/dahka" } });
  assert.equal(report.summary.storeReachable, null);
  const usage = bySlug(report, "dreaming").channels.find((entry) => entry.id === "usage");
  assert.equal(usage.status, "live");
  assert.equal(usage.reachable, null);
});

test("the report inherits the shared payment path instead of recomputing it", () => {
  const flow = {
    summary: { sellableCurrencies: 3, totalCurrencies: 34, revenuePath: "manual" },
  };
  const report = buildAppRevenue({ env: {}, flow });
  assert.deepEqual(report.summary.payment, {
    sellableCurrencies: 3,
    totalCurrencies: 34,
    revenuePath: "manual",
  });
});

test("the report is deterministic for a given environment", () => {
  const first = buildAppRevenue({ env: READY_ENV, now: () => "2027-01-01T00:00:00.000Z" });
  const second = buildAppRevenue({ env: READY_ENV, now: () => "2027-01-01T00:00:00.000Z" });
  assert.deepEqual(second, first);
  assert.equal(first.generatedAt, "2027-01-01T00:00:00.000Z");
});
