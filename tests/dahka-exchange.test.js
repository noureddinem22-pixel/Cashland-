import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EXCHANGE_COPY, EXCHANGE_PATH, getExchangeCopy } from "../lib/exchange.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("exchange copy has FR/EN/AR parity and stays prepared, not active", () => {
  const fr = Object.keys(getExchangeCopy("fr")).sort();
  assert.deepEqual(Object.keys(getExchangeCopy("en")).sort(), fr);
  assert.deepEqual(Object.keys(getExchangeCopy("ar")).sort(), fr);
  assert.deepEqual(Object.keys(getExchangeCopy("dz")).sort(), fr);
  assert.equal(EXCHANGE_PATH, "/dahka-exchange");
  for (const locale of ["fr", "en", "ar"]) {
    const copy = EXCHANGE_COPY[locale];
    const all = JSON.stringify(copy);
    assert.match(all, /149 €|€149/);
    assert.equal(copy.merchantSteps.length, 3);
    assert.equal(copy.agencySteps.length, 3);
    // Aucun prix de commission inventé, aucune promesse de revenu.
    assert.doesNotMatch(all.replace(/100\s*%/g, ""), /\d+\s*%|garanti|guaranteed|مضمون/i);
  }
  assert.match(EXCHANGE_COPY.fr.eyebrow, /pas encore actif/);
  assert.match(EXCHANGE_COPY.en.eyebrow, /not yet active/);
  assert.match(EXCHANGE_COPY.fr.modelBody, /Aucune commission n'est prélevée/);
  assert.match(EXCHANGE_COPY.fr.honestBody, /consentement explicite/);
});

test("exchange page, sitemap, robots and funnel events are wired", () => {
  const page = readFileSync(new URL("../app/dahka-exchange/page.js", import.meta.url), "utf8");
  assert.match(page, /exchange_view/);
  assert.match(page, /exchange_merchant_click/);
  assert.match(page, /exchange_agency_click/);
  assert.match(page, /\/partenaires/);
  assert.match(page, /PILOT_HREF/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML/);

  const urls = sitemap().map((entry) => entry.url);
  assert.ok(urls.some((url) => url.endsWith("/dahka-exchange")));
  assert.ok(robots().rules[0].allow.includes("/dahka-exchange"));

  for (const event of [
    "exchange_view",
    "exchange_merchant_click",
    "exchange_agency_click",
    "exchange_test_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-26", event: "exchange_view", total: 20 },
    { day: "2026-12-26", event: "exchange_merchant_click", total: 5 },
    { day: "2026-12-26", event: "exchange_agency_click", total: 2 },
    { day: "2026-12-26", event: "exchange_test_click", total: 10 },
  ]);
  assert.equal(summary.rates.exchange_merchant_per_view, 25);
  assert.equal(summary.rates.exchange_agency_per_view, 10);
  assert.equal(summary.rates.exchange_test_per_view, 50);
});
