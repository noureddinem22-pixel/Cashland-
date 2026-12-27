import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SYSTEME_REVENUS_COPY,
  SYSTEME_REVENUS_ES_PATH,
  SYSTEME_REVENUS_PATH,
  SYSTEME_REVENUS_PT_PATH,
  getSystemeRevenusCopy,
  recommendRevenuePath,
} from "../lib/systeme-revenus.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("revenue engine is deterministic and recommends proven offers only", () => {
  const a = recommendRevenuePath({
    country: "france",
    language: "fr",
    merchantType: "marchand",
    catalogSize: "petit",
  });
  const b = recommendRevenuePath({
    country: "france",
    language: "fr",
    merchantType: "marchand",
    catalogSize: "petit",
  });
  assert.deepEqual(a, b);
  assert.equal(a.offerId, "pilot");
  assert.equal(a.tierId, "essentiel");
  assert.equal(a.pricesEur.pilot, 149);
  assert.equal(a.generatedByModel, false);
  assert.equal(a.revenuePromised, false);

  assert.equal(
    recommendRevenuePath({ catalogSize: "moyen" }).tierId,
    "croissance",
  );
  assert.equal(recommendRevenuePath({ catalogSize: "grand" }).tierId, "pro");
  const huge = recommendRevenuePath({ catalogSize: "tres-grand" });
  assert.equal(huge.offerId, "custom-quote");
  assert.equal(huge.tierId, null);

  const agency = recommendRevenuePath({ merchantType: "agence", language: "es" });
  assert.equal(agency.offerId, "partner");
  assert.equal(agency.channelId, "exchange");
  assert.equal(agency.productHref, "/es/commerce-guardian");
  assert.equal(agency.guideHref, "/es/guides");

  const docs = recommendRevenuePath({ merchantType: "documents" });
  assert.equal(docs.offerId, "proofflow");
  assert.equal(docs.pricesEur.proofflow, 49);

  const maghreb = recommendRevenuePath({ country: "maghreb", language: "ar" });
  assert.equal(maghreb.channelId, "checklist");

  const fallback = recommendRevenuePath({ country: "??", language: "??" });
  assert.equal(fallback.country, "autre");
  assert.equal(fallback.language, "fr");
});

test("revenue copy has FR/EN/AR/ES/PT parity and honest limits", () => {
  const fr = Object.keys(getSystemeRevenusCopy("fr")).sort();
  for (const locale of ["en", "ar", "dz", "es", "pt"]) {
    assert.deepEqual(Object.keys(getSystemeRevenusCopy(locale)).sort(), fr, locale);
  }
  assert.equal(SYSTEME_REVENUS_PATH, "/systeme-revenus");
  assert.equal(SYSTEME_REVENUS_ES_PATH, "/es/sistema-ingresos");
  assert.equal(SYSTEME_REVENUS_PT_PATH, "/pt/sistema-receitas");
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = SYSTEME_REVENUS_COPY[locale];
    assert.equal(copy.plan.length, 4, locale);
    const all = JSON.stringify(copy);
    assert.match(all, /149 €|€149/, locale);
    assert.match(all, /49 €|€49/, locale);
    assert.match(all, /0,00 €|€0\.00/, locale);
    assert.doesNotMatch(all, /buy\.stripe\.com/, locale);
  }
});

test("revenue pages, sitemap, robots and funnel are wired", () => {
  const page = readFileSync(
    new URL("../app/systeme-revenus/page.js", import.meta.url),
    "utf8",
  );
  assert.match(page, /revenus_view/);
  assert.match(page, /revenus_fonds_click/);
  assert.match(page, /\/generer-fonds/);
  assert.match(page, /\/affiliation/);
  assert.match(page, /\/dahka-exchange/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML/);
  assert.doesNotMatch(page, /buy\.stripe\.com/);

  for (const linked of [
    "../app/generer-fonds/page.js",
    "../app/affiliation/page.js",
    "../app/dahka-exchange/page.js",
  ]) {
    const source = readFileSync(new URL(linked, import.meta.url), "utf8");
    assert.match(source, /\/systeme-revenus/, linked);
  }

  const urls = sitemap().map((entry) => entry.url);
  for (const path of [
    "/systeme-revenus",
    "/es/sistema-ingresos",
    "/pt/sistema-receitas",
  ]) {
    assert.ok(urls.some((url) => url.endsWith(path)), path);
    assert.ok(robots().rules[0].allow.includes(path), path);
  }

  for (const event of [
    "revenus_view",
    "revenus_recommendation",
    "revenus_test_click",
    "revenus_quote_click",
    "revenus_fonds_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-27", event: "revenus_view", total: 20 },
    { day: "2026-12-27", event: "revenus_recommendation", total: 10 },
    { day: "2026-12-27", event: "revenus_test_click", total: 5 },
    { day: "2026-12-27", event: "revenus_quote_click", total: 2 },
  ]);
  assert.equal(summary.rates.revenus_recommendation_per_view, 50);
  assert.equal(summary.rates.revenus_test_per_view, 25);
  assert.equal(summary.rates.revenus_quote_per_view, 10);
});
