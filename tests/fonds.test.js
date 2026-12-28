import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  FONDS_CHANNEL_IDS,
  FONDS_COPY,
  FONDS_PATH,
  getFondsCopy,
} from "../lib/fonds.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("fonds copy has FR/EN/AR parity, seven channels, honest state", () => {
  const fr = Object.keys(getFondsCopy("fr")).sort();
  assert.deepEqual(Object.keys(getFondsCopy("en")).sort(), fr);
  assert.deepEqual(Object.keys(getFondsCopy("ar")).sort(), fr);
  assert.deepEqual(Object.keys(getFondsCopy("dz")).sort(), fr);
  assert.equal(FONDS_PATH, "/generer-fonds");
  for (const locale of ["fr", "en", "ar"]) {
    const copy = FONDS_COPY[locale];
    assert.deepEqual(
      copy.channels.map((channel) => channel.id),
      [...FONDS_CHANNEL_IDS],
    );
    for (const channel of copy.channels) {
      assert.ok(channel.name.length > 0);
      assert.ok(channel.state.length > 0);
      assert.ok(channel.trigger.length > 0);
      assert.match(channel.href, /^\//);
    }
    const all = JSON.stringify(copy);
    assert.match(all, /149 €|€149/);
    assert.match(all, /49 €|€49/);
    assert.match(all, /30,52 €|€30\.52/);
    assert.match(all, /0,00 €|€0\.00/);
    // Aucun pourcentage ni promesse : seules les négations honnêtes restent.
    const scrubbed = all
      .replace(/Aucun fonds n'est promis/g, "")
      .replace(/aucun revenu n'est garanti/g, "")
      .replace(/No funds are promised/g, "")
      .replace(/no income is guaranteed/g, "")
      .replace(/لا أموال موعودة/g, "")
      .replace(/لا دخل مضمون/g, "");
    assert.doesNotMatch(scrubbed, /\d+\s*%|garanti|guaranteed|مضمون/i);
  }
  assert.match(FONDS_COPY.fr.lead, /0,00 €/);
  assert.match(FONDS_COPY.fr.honestBody, /Aucun fonds n'est promis/);
  assert.match(FONDS_COPY.en.honestBody, /No funds are promised/);
});

test("fonds page, sitemap, robots and funnel events are wired", () => {
  const page = readFileSync(
    new URL("../app/generer-fonds/page.js", import.meta.url),
    "utf8",
  );
  assert.match(page, /fonds_view/);
  assert.match(page, /fonds_quote_click/);
  assert.match(page, /fonds_test_click/);
  assert.match(page, /fonds_partner_click/);
  assert.match(page, /\/services\?offer=commerce-guardian#devis/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML/);
  assert.doesNotMatch(page, /buy\.stripe\.com/);
  assert.doesNotMatch(page, /[?&](ref|aff|utm_)=/);

  const urls = sitemap().map((entry) => entry.url);
  assert.ok(urls.some((url) => url.endsWith("/generer-fonds")));
  assert.ok(robots().rules[0].allow.includes("/generer-fonds"));

  for (const event of [
    "fonds_view",
    "fonds_quote_click",
    "fonds_test_click",
    "fonds_partner_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-27", event: "fonds_view", total: 20 },
    { day: "2026-12-27", event: "fonds_quote_click", total: 5 },
    { day: "2026-12-27", event: "fonds_test_click", total: 10 },
    { day: "2026-12-27", event: "fonds_partner_click", total: 2 },
  ]);
  assert.equal(summary.rates.fonds_quote_per_view, 25);
  assert.equal(summary.rates.fonds_test_per_view, 50);
  assert.equal(summary.rates.fonds_partner_per_view, 10);
});

test("fonds state dated 28/12/2026: batch 1 sent, AdSense review requested, registration signed", () => {
  assert.match(FONDS_COPY.fr.eyebrow, /28 décembre 2026/);
  assert.match(FONDS_COPY.en.eyebrow, /28 December 2026/);
  assert.doesNotMatch(JSON.stringify(FONDS_COPY), /27 décembre 2026|27 December 2026/);
  const pilot = FONDS_COPY.fr.channels.find((c) => c.id === "pilot");
  assert.match(pilot.state, /28\/12\/2026/);
  assert.match(pilot.state, /4 marchands sur 5/);
  assert.match(pilot.state, /0 vente/);
  const adsense = FONDS_COPY.fr.channels.find((c) => c.id === "adsense");
  assert.match(adsense.state, /examen Google demandé le 28\/12\/2026/);
  assert.match(adsense.state, /en préparation/);
  assert.match(adsense.state, /aucun revenu publicitaire/);
  assert.match(FONDS_COPY.fr.honestBody, /formalité d'immatriculation.*signée le 28\/12\/2026/);
  assert.match(FONDS_COPY.fr.honestBody, /paiement est volontairement en pause/);
  assert.match(FONDS_COPY.fr.lead, /0,00 €/);
});
