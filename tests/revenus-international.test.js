import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  INTL_CIRCLES,
  INTL_COPY,
  INTL_ES_PATH,
  INTL_PATH,
  INTL_PT_PATH,
  getIntlCopy,
  summarizeIntl,
} from "../lib/revenus-international.js";
import { FLUX_CHANNEL_IDS } from "../lib/flux-financier.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("intl engine: five proof-gated circles, honest summary", () => {
  assert.equal(INTL_PATH, "/revenus-international");
  assert.equal(INTL_ES_PATH, "/es/ingresos-internacionales");
  assert.equal(INTL_PT_PATH, "/pt/receitas-internacionais");
  const summary = summarizeIntl();
  assert.equal(summary.totalCircles, 5);
  assert.deepEqual(summary.byStatus, { active: 1, prepared: 4 });
  assert.equal(summary.totalAssets, 23);
  assert.equal(summary.totalGates, 14);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.deepEqual(summary.expansionQueue, [
    "francophone",
    "maghreb",
    "english",
    "spanish",
    "portuguese",
  ]);
  assert.equal(summary.nextCircle, "maghreb");
  // Only real fund channels, never an invented one; advertising and
  // recoverable funds are not circle-commercial channels.
  for (const circle of INTL_CIRCLES) {
    for (const channel of circle.channels) {
      assert.ok(FLUX_CHANNEL_IDS.includes(channel), channel);
    }
    for (const asset of circle.assets) assert.match(asset, /^\//);
    assert.ok(circle.gates.includes("first_sale"), circle.id);
  }
  assert.deepEqual(summary.uncoveredChannels, ["adsense", "recoverable"]);
});

test("intl copy has 5-language parity and no promise", () => {
  const fr = Object.keys(getIntlCopy("fr")).sort();
  for (const locale of ["en", "ar", "es", "pt"]) {
    assert.deepEqual(Object.keys(getIntlCopy(locale)).sort(), fr, locale);
    assert.deepEqual(
      Object.keys(INTL_COPY[locale].circles).sort(),
      Object.keys(INTL_COPY.fr.circles).sort(),
    );
  }
  assert.deepEqual(Object.keys(getIntlCopy("dz")).sort(), fr);
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const all = JSON.stringify(INTL_COPY[locale]);
    assert.match(all, /149 €|€149/);
    assert.match(all, /0,00 €|€0\.00/);
    assert.doesNotMatch(all, /buy\.stripe\.com/);
  }
  assert.match(INTL_COPY.fr.honestBody, /Aucun montant/);
  assert.match(INTL_COPY.fr.ruleBody, /première vente/);
});

test("intl pages, sitemap, robots and funnel are wired", () => {
  const page = readFileSync(
    new URL("../app/revenus-international/page.js", import.meta.url),
    "utf8",
  );
  for (const event of [
    "intl_view",
    "intl_quote_click",
    "intl_test_click",
    "intl_flux_click",
    "intl_fonds_click",
    "intl_circle_click",
  ]) {
    assert.match(page, new RegExp(event));
    assert.equal(isFunnelEvent(event), true, event);
  }
  assert.doesNotMatch(page, /dangerouslySetInnerHTML|buy\.stripe\.com/);
  const urls = sitemap().map((entry) => entry.url);
  for (const path of [INTL_PATH, INTL_ES_PATH, INTL_PT_PATH]) {
    assert.ok(urls.some((url) => url.endsWith(path)), path);
    assert.ok(robots().rules[0].allow.includes(path), path);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-27", event: "intl_view", total: 20 },
    { day: "2026-12-27", event: "intl_quote_click", total: 5 },
    { day: "2026-12-27", event: "intl_circle_click", total: 10 },
  ]);
  assert.equal(summary.rates.intl_quote_per_view, 25);
  assert.equal(summary.rates.intl_circle_per_view, 50);
});
