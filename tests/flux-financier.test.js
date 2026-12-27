import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  FLUX_CHANNELS,
  FLUX_COPY,
  FLUX_ES_PATH,
  FLUX_MATCHES_FONDS,
  FLUX_PATH,
  FLUX_PT_PATH,
  getFluxCopy,
  summarizeFlux,
} from "../lib/flux-financier.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("flux engine: seven channels, honest summary, real prices only", () => {
  assert.equal(FLUX_PATH, "/flux-financier");
  assert.equal(FLUX_ES_PATH, "/es/flujo-financiero");
  assert.equal(FLUX_PT_PATH, "/pt/fluxo-financeiro");
  assert.equal(FLUX_MATCHES_FONDS, true);
  const summary = summarizeFlux();
  assert.equal(summary.totalChannels, 7);
  assert.deepEqual(summary.byReadiness, { ready: 2, prepared: 3, external: 2 });
  assert.deepEqual(summary.byOwner, { market: 4, owner: 2, third_party: 1 });
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.deepEqual(summary.tierPricesEur, [9, 19, 29]);
  assert.equal(summary.triggerQueue[0], "pilot");
  const prices = Object.fromEntries(FLUX_CHANNELS.map((c) => [c.id, c.priceCents]));
  assert.equal(prices.pilot, 14900);
  assert.equal(prices.proofflow, 4900);
  assert.equal(prices.recoverable, 3052);
  assert.equal(prices.adsense, null);
  assert.equal(prices.affiliation, null);
  assert.equal(prices.exchange, null);
  for (const channel of FLUX_CHANNELS) {
    assert.match(channel.href, /^\//);
    assert.equal(isFunnelEvent(channel.funnelEvent), true, channel.funnelEvent);
  }
});

test("flux copy has 5-language parity and no promise", () => {
  const fr = Object.keys(getFluxCopy("fr")).sort();
  for (const locale of ["en", "ar", "es", "pt"]) {
    assert.deepEqual(Object.keys(getFluxCopy(locale)).sort(), fr, locale);
    assert.deepEqual(
      Object.keys(FLUX_COPY[locale].channels).sort(),
      Object.keys(FLUX_COPY.fr.channels).sort(),
    );
  }
  assert.deepEqual(Object.keys(getFluxCopy("dz")).sort(), fr);
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const all = JSON.stringify(FLUX_COPY[locale]);
    assert.match(all, /149 €|€149/);
    assert.match(all, /0,00 €|€0\.00/);
    assert.doesNotMatch(all, /buy\.stripe\.com/);
  }
  assert.match(FLUX_COPY.fr.honestBody, /Aucun montant/);
});

test("flux pages, sitemap, robots and funnel are wired", () => {
  const page = readFileSync(new URL("../app/flux-financier/page.js", import.meta.url), "utf8");
  for (const event of ["flux_view", "flux_quote_click", "flux_test_click", "flux_simulator_click", "flux_fonds_click"]) {
    assert.match(page, new RegExp(event));
    assert.equal(isFunnelEvent(event), true, event);
  }
  assert.doesNotMatch(page, /dangerouslySetInnerHTML|buy\.stripe\.com/);
  const urls = sitemap().map((entry) => entry.url);
  for (const path of [FLUX_PATH, FLUX_ES_PATH, FLUX_PT_PATH]) {
    assert.ok(urls.some((url) => url.endsWith(path)), path);
    assert.ok(robots().rules[0].allow.includes(path), path);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-27", event: "flux_view", total: 20 },
    { day: "2026-12-27", event: "flux_quote_click", total: 5 },
    { day: "2026-12-27", event: "flux_simulator_click", total: 10 },
  ]);
  assert.equal(summary.rates.flux_quote_per_view, 25);
  assert.equal(summary.rates.flux_simulator_per_view, 50);
});
