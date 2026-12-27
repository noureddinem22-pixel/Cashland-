import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  GMM_COPY,
  GMM_ES_PATH,
  GMM_PATH,
  GMM_PRODUCTS,
  GMM_PT_PATH,
  getGmmCopy,
  summarizeGmm,
} from "../lib/global-money-making.js";
import { FLUX_CHANNEL_IDS } from "../lib/flux-financier.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("gmm engine: ten phase-2 products mapped to proven assets, no duplicate", () => {
  assert.equal(GMM_PATH, "/global-money-making");
  assert.equal(GMM_ES_PATH, "/es/tecnologia-global-ingresos");
  assert.equal(GMM_PT_PATH, "/pt/tecnologia-global-receitas");
  const summary = summarizeGmm();
  assert.equal(summary.totalProducts, 10);
  assert.deepEqual(summary.byStatus, { live: 1, prepared: 7, gated: 2 });
  assert.equal(summary.totalAssets, 26);
  assert.equal(summary.totalGates, 30);
  assert.equal(summary.readinessPercent, 57);
  assert.deepEqual(summary.pricedProducts, ["diagnostic_saas"]);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.nextProduct, "ai_agents");
  assert.equal(new Set(GMM_PRODUCTS.map((p) => p.id)).size, 10);
  assert.deepEqual(
    GMM_PRODUCTS.map((p) => p.priority),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );
  for (const product of GMM_PRODUCTS) {
    for (const channel of product.channels) {
      assert.ok(FLUX_CHANNEL_IDS.includes(channel), channel);
    }
    for (const asset of product.assets) assert.match(asset, /^\//);
    assert.ok(product.gates.includes("first_sale"), product.id);
    // A gated product is never presented as sellable or priced.
    if (product.status === "gated") assert.equal(product.priced, false);
  }
  // The paid API stays gated: documented but not externally readable.
  const api = GMM_PRODUCTS.find((p) => p.id === "ai_api");
  assert.equal(api.status, "gated");
  assert.deepEqual(api.channels, []);
  assert.deepEqual(summary.uncoveredChannels, ["proofflow", "recoverable"]);
});

test("gmm copy has 5-language parity and no promise", () => {
  const fr = Object.keys(getGmmCopy("fr")).sort();
  for (const locale of ["en", "ar", "es", "pt"]) {
    assert.deepEqual(Object.keys(getGmmCopy(locale)).sort(), fr, locale);
    assert.deepEqual(
      Object.keys(GMM_COPY[locale].products).sort(),
      Object.keys(GMM_COPY.fr.products).sort(),
    );
  }
  assert.deepEqual(Object.keys(getGmmCopy("dz")).sort(), fr);
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const all = JSON.stringify(GMM_COPY[locale]);
    assert.match(all, /149 €|€149/);
    assert.match(all, /0,00 €|€0\.00/);
    assert.doesNotMatch(all, /buy\.stripe\.com/);
  }
  assert.match(GMM_COPY.fr.honestBody, /Aucun montant/);
  assert.match(GMM_COPY.fr.ruleBody, /première vente/);
});

test("gmm pages, sitemap, robots and funnel are wired", () => {
  const page = readFileSync(
    new URL("../app/global-money-making/page.js", import.meta.url),
    "utf8",
  );
  for (const event of [
    "gmm_view",
    "gmm_quote_click",
    "gmm_test_click",
    "gmm_flux_click",
    "gmm_product_click",
  ]) {
    assert.match(page, new RegExp(event));
    assert.equal(isFunnelEvent(event), true, event);
  }
  assert.doesNotMatch(page, /dangerouslySetInnerHTML|buy\.stripe\.com/);
  const urls = sitemap().map((entry) => entry.url);
  for (const path of [GMM_PATH, GMM_ES_PATH, GMM_PT_PATH]) {
    assert.ok(urls.some((url) => url.endsWith(path)), path);
    assert.ok(robots().rules[0].allow.includes(path), path);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-27", event: "gmm_view", total: 20 },
    { day: "2026-12-27", event: "gmm_quote_click", total: 5 },
    { day: "2026-12-27", event: "gmm_product_click", total: 10 },
  ]);
  assert.equal(summary.rates.gmm_quote_per_view, 25);
  assert.equal(summary.rates.gmm_product_per_view, 50);
});
