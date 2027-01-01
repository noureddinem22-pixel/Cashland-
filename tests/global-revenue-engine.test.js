import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ENGINE_AI_CAPABILITIES,
  ENGINE_COPY,
  ENGINE_MONETIZATION,
  ENGINE_PRODUCTS,
  REVENUE_ENGINE_ES_PATH,
  REVENUE_ENGINE_PATH,
  REVENUE_ENGINE_PT_PATH,
  analyzeDeclaredFinancials,
  getEngineCopy,
  summarizeRevenueEngine,
} from "../lib/global-revenue-engine.js";
import { FUNNEL_EVENTS, isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("revenue engine maps 8 products and 7 AI capabilities honestly", () => {
  assert.equal(REVENUE_ENGINE_PATH, "/moteur-revenus-global");
  assert.equal(REVENUE_ENGINE_ES_PATH, "/es/motor-global-ingresos");
  assert.equal(REVENUE_ENGINE_PT_PATH, "/pt/motor-global-receitas");
  assert.equal(ENGINE_PRODUCTS.length, 8);
  assert.equal(new Set(ENGINE_PRODUCTS.map((p) => p.path)).size, 8);
  assert.equal(ENGINE_AI_CAPABILITIES.length, 7);
  const summary = summarizeRevenueEngine();
  assert.equal(summary.productsByStatus.proven, 2);
  assert.equal(summary.productsByStatus.prepared, 6);
  assert.equal(summary.aiByStatus.proven, 1);
  assert.equal(summary.aiByStatus.prepared, 6);
  assert.equal(summary.aiAutonomous, 0);
  assert.equal(summary.monetizationModes, 9);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.exampleFictional, true);
  for (const mode of ENGINE_MONETIZATION) assert.equal(mode.priceCents, null, mode.id);
});

test("financial control separates declared figures, never verifies", () => {
  const example = analyzeDeclaredFinancials({
    revenueCents: 149000, collectedCents: 149000, expensesCents: 20000,
    refundsCents: 0, recurringCents: 2900, forecastCents: 300000,
  });
  assert.equal(example.declared, true);
  assert.equal(example.verified, false);
  assert.equal(example.executesTransactions, false);
  assert.equal(example.grossMarginCents, 149000);
  assert.equal(example.netProfitCents, 129000);
  assert.equal(example.collectionRatePct, 100);
  assert.equal(example.recurringSharePct, 1.9);
  assert.deepEqual(example.flags, []);

  const empty = analyzeDeclaredFinancials({});
  assert.equal(empty.collectionRatePct, null);
  assert.ok(empty.flags.includes("NO_DECLARED_REVENUE"));

  const risky = analyzeDeclaredFinancials({
    revenueCents: 10000, collectedCents: 5000, expensesCents: 9000,
    refundsCents: 1000, forecastCents: 50000,
  });
  assert.ok(risky.flags.includes("UNPAID_REVENUE"));
  assert.ok(risky.flags.includes("NEGATIVE_NET_PROFIT"));
  assert.ok(risky.flags.includes("REFUNDS_PRESENT"));
});

test("engine copy exists in 5 languages with key parity", () => {
  const locales = ["fr", "en", "ar", "es", "pt"];
  const reference = Object.keys(ENGINE_COPY.fr).sort();
  for (const locale of locales) {
    assert.deepEqual(Object.keys(ENGINE_COPY[locale]).sort(), reference, locale);
    assert.equal(Object.keys(ENGINE_COPY[locale].productNames).length, 8, locale);
    assert.equal(Object.keys(ENGINE_COPY[locale].aiNames).length, 7, locale);
    assert.match(ENGINE_COPY[locale].lead, /0,00|€0\.00/);
  }
  assert.equal(getEngineCopy("dz"), ENGINE_COPY.ar);
  assert.equal(getEngineCopy("xx"), ENGINE_COPY.fr);
});

test("engine funnel events are allowlisted and summarised", () => {
  for (const event of [
    "engine_view", "engine_quote_click", "engine_test_click",
    "engine_flux_click", "engine_tower_click", "engine_product_click",
  ]) assert.equal(isFunnelEvent(event), true, event);
  // 266 marketing events + the 8 revenue-funnel steps emitted by /api/events.
  assert.equal(FUNNEL_EVENTS.size, 274);
  const summary = summarizeFunnel([
    { event: "engine_view", total: 10 },
    { event: "engine_quote_click", total: 2 },
    { event: "engine_product_click", total: 5 },
  ]);
  assert.equal(summary.rates.engine_quote_per_view, 20);
  assert.equal(summary.rates.engine_product_per_view, 50);
});

test("engine routes are in sitemap, robots and page source", () => {
  const urls = sitemap().map((entry) => entry.url);
  for (const path of [REVENUE_ENGINE_PATH, REVENUE_ENGINE_ES_PATH, REVENUE_ENGINE_PT_PATH]) {
    assert.ok(urls.some((url) => url.endsWith(path)), path);
  }
  const allow = robots().rules[0].allow;
  for (const path of [REVENUE_ENGINE_PATH, REVENUE_ENGINE_ES_PATH, REVENUE_ENGINE_PT_PATH]) {
    assert.ok(allow.includes(path), path);
  }
  const page = readFileSync(
    new URL("../app/moteur-revenus-global/page.js", import.meta.url), "utf8",
  );
  assert.match(page, /engine_view/);
  assert.match(page, /ENGINE_PRODUCTS/);
  assert.match(page, /ENGINE_AI_CAPABILITIES/);
});
