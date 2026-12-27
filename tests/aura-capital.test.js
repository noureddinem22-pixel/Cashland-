import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AURA_CAPITAL_ES_PATH,
  AURA_CAPITAL_PATH,
  AURA_CAPITAL_PT_PATH,
  AURA_COPY,
  AURA_MODULES,
  AURA_PLANS,
  analyzeAuraCapital,
  getAuraCopy,
  summarizeAuraCapital,
} from "../lib/aura-capital.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("aura capital maps 10 modules honestly, proven funds stay zero", () => {
  assert.equal(AURA_CAPITAL_PATH, "/aura-capital");
  assert.equal(AURA_CAPITAL_ES_PATH, "/es/aura-capital");
  assert.equal(AURA_CAPITAL_PT_PATH, "/pt/aura-capital");
  assert.equal(AURA_MODULES.length, 10);
  const summary = summarizeAuraCapital();
  assert.equal(summary.modules, 10);
  assert.equal(summary.byStatus.proven, 3);
  assert.equal(summary.byStatus.prepared, 7);
  assert.equal(summary.byStatus.absent, 0);
  assert.equal(summary.plans, 6);
  assert.equal(summary.plansPrepared, 6);
  assert.equal(summary.provenFundsCents, 0);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.exampleFictional, true);
  for (const plan of AURA_PLANS) {
    if (plan.id !== "freemium") assert.equal(plan.priceCents, null, plan.id);
  }
});

test("aura engine analyses declared data, caps score on negative net", () => {
  const healthy = analyzeAuraCapital({
    capitalCents: 1000000,
    monthlyRevenueCents: 300000,
    monthlyCostsCents: 240000,
    cashReserveCents: 720000,
    debtCents: 100000,
  });
  assert.equal(healthy.declared, true);
  assert.equal(healthy.verified, false);
  assert.equal(healthy.executesTransactions, false);
  assert.equal(healthy.monthlyNetCents, 60000);
  assert.equal(healthy.burnCents, 0);
  assert.equal(healthy.runwayMonths, null);
  assert.equal(healthy.reserveMonths, 3);
  assert.equal(healthy.savingsRatePct, 20);
  assert.equal(healthy.leveragePct, 10);
  assert.equal(healthy.healthScore, 100);
  assert.deepEqual(healthy.flags, []);

  const fragile = analyzeAuraCapital({
    capitalCents: 100000,
    monthlyRevenueCents: 50000,
    monthlyCostsCents: 90000,
    cashReserveCents: 80000,
    debtCents: 80000,
  });
  assert.equal(fragile.monthlyNetCents, -40000);
  assert.equal(fragile.burnCents, 40000);
  assert.equal(fragile.runwayMonths, 2);
  assert.ok(fragile.healthScore <= 59);
  assert.ok(fragile.flags.includes("NEGATIVE_MONTHLY_NET"));
  assert.ok(fragile.flags.includes("RUNWAY_UNDER_6_MONTHS"));
  assert.ok(fragile.flags.includes("DEBT_OVER_HALF_CAPITAL"));

  const empty = analyzeAuraCapital({});
  assert.equal(empty.healthScore, 0);
  assert.ok(empty.flags.includes("NO_DECLARED_REVENUE"));
  assert.ok(empty.flags.includes("NO_DECLARED_CAPITAL"));
});

test("aura copy has 5-language parity and no promise", () => {
  const fr = Object.keys(getAuraCopy("fr")).sort();
  for (const locale of ["en", "ar", "es", "pt"]) {
    assert.deepEqual(Object.keys(getAuraCopy(locale)).sort(), fr, locale);
    assert.deepEqual(
      Object.keys(getAuraCopy(locale).moduleNames).sort(),
      Object.keys(getAuraCopy("fr").moduleNames).sort(),
      locale,
    );
    assert.deepEqual(
      Object.keys(getAuraCopy(locale).statuses).sort(),
      Object.keys(getAuraCopy("fr").statuses).sort(),
      locale,
    );
  }
  assert.equal(getAuraCopy("dz"), AURA_COPY.ar);
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const text = JSON.stringify(getAuraCopy(locale));
    assert.match(text, /0,00|0\.00/);
    assert.doesNotMatch(text, /garanti|guaranteed|garantizado|garantido|مضمون/i);
  }
});

test("aura funnel events, sitemap, robots and pages are wired", () => {
  for (const event of [
    "aura_capital_view",
    "aura_capital_quote_click",
    "aura_capital_flux_click",
    "aura_capital_tower_click",
    "aura_capital_fonds_click",
    "aura_capital_module_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const summary = summarizeFunnel([
    { event: "aura_capital_view", total: 10 },
    { event: "aura_capital_quote_click", total: 2 },
    { event: "aura_capital_module_click", total: 5 },
  ]);
  assert.equal(summary.rates.aura_capital_quote_per_view, 20);
  assert.equal(summary.rates.aura_capital_module_per_view, 50);
  const paths = sitemap().map((entry) => new URL(entry.url).pathname);
  for (const path of [AURA_CAPITAL_PATH, AURA_CAPITAL_ES_PATH, AURA_CAPITAL_PT_PATH]) {
    assert.ok(paths.includes(path), path);
  }
  const rules = JSON.stringify(robots());
  for (const path of [AURA_CAPITAL_PATH, AURA_CAPITAL_ES_PATH, AURA_CAPITAL_PT_PATH]) {
    assert.ok(rules.includes(path), path);
  }
  const page = readFileSync(
    new URL("../app/aura-capital/page.js", import.meta.url),
    "utf8",
  );
  assert.match(page, /aura_capital_view/);
  assert.match(page, /summarizeAuraCapital/);
});
