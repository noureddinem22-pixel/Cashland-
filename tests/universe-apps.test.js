import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  UNIVERSE_APP_IDS,
  buildUniverseExample,
  getUniverseApp,
  getUniverseIndex,
} from "../lib/universe-apps.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";

function read(path) {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

test("universe apps: 8 applications, FR/EN/AR, aucun prix inventé", () => {
  assert.equal(UNIVERSE_APP_IDS.length, 8);
  for (const locale of ["fr", "en", "ar", "dz"]) {
    for (const id of UNIVERSE_APP_IDS) {
      const app = getUniverseApp(id, locale);
      assert.ok(app.name.length > 0, id);
      assert.ok(app.title.length > 0, id);
      assert.ok(app.lead.length > 0, id);
      assert.ok(app.limits.length > 0, id);
      assert.ok(app.metaDescription.length > 0, id);
      // Aucun prix chiffré : sur devis tant qu'aucun prix n'existe.
      assert.doesNotMatch(app.ui.status, /\d+\s*€/, id);
      assert.doesNotMatch(app.ui.offer, /\d+\s*€/, id);
    }
  }
  assert.equal(getUniverseApp("inconnu", "fr"), null);
});

test("universe examples are computed by the real engines and honest", () => {
  for (const id of UNIVERSE_APP_IDS) {
    const lines = buildUniverseExample(id);
    assert.ok(lines.length >= 3, id);
    for (const [label, value] of lines) {
      assert.ok(String(label).length > 0, id);
      assert.ok(String(value).length > 0, id);
    }
  }
  const boalem = Object.fromEntries(buildUniverseExample("boalem-ai"));
  assert.equal(boalem["Généré par modèle"], "non");
  assert.match(boalem["Langue / écriture"], /darija/);
  assert.equal(boalem.Intention, "suivi de commande");
  const aura = Object.fromEntries(buildUniverseExample("aura-automation-hub"));
  assert.match(aura.Mode, /simulation/);
  assert.equal(aura["Approbation requise"], "oui");
  const dreaming = Object.fromEntries(buildUniverseExample("dreaming"));
  assert.equal(dreaming.Résultats, "1");
});

test("universe index links the 15 applications with real statuses", () => {
  for (const locale of ["fr", "en", "ar"]) {
    const { apps } = getUniverseIndex(locale);
    assert.equal(apps.length, 15);
    const ids = apps.map((app) => app.id);
    assert.equal(new Set(ids).size, 15);
    for (const app of apps) assert.match(app.href, /^\//);
  }
  const fr = getUniverseIndex("fr").apps;
  const byId = Object.fromEntries(fr.map((app) => [app.id, app]));
  assert.match(byId["commerce-guardian"].price, /149/);
  assert.match(byId.proofflow.price, /49/);
  assert.equal(byId["trust-passport"].href, "/trust-passport");
  assert.match(byId["clic-dino"].price, /BLOQUÉ/);
  assert.doesNotMatch(byId["boalem-ai"].price, /\d+\s*€/);
  const counts = {};
  for (const app of fr) counts[app.status] = (counts[app.status] || 0) + 1;
  assert.deepEqual(counts, { "EN PRODUCTION": 1, "EN COURS": 13, "BLOQUÉ": 1 });

  // Verrouillage 28/12/2026 : le registre compte 15 applications
  // (1 en production, 13 en cours, 1 bloquée) depuis Trust Passport.
  // Aucune surface actuelle ne doit annoncer 14 applications / 12 en cours.
  const expectedCopy = {
    fr: [/15 applications/, /treize en cours/, /13 en cours/],
    en: [/15 applications/, /thirteen in progress/, /13 in progress/],
    ar: [/الخمسة عشر/, /ثلاثة عشر قيد التطوير/, /13 قيد التطوير/],
  };
  for (const locale of ["fr", "en", "ar"]) {
    const { ui } = getUniverseIndex(locale);
    const copy = [ui.indexTitle, ui.indexLead, ui.indexMetaTitle, ui.indexMetaDescription].join(" ");
    for (const pattern of expectedCopy[locale]) assert.match(copy, pattern, locale);
    const tower = getUniverseApp("nexus-control-tower", locale);
    assert.match(`${tower.lead} ${tower.metaDescription}`, /15|الخمسة عشر/, locale);
  }
  for (const path of ["lib/universe-apps.js", "lib/dahka-ai.js", "lib/enterprise-tools.js"]) {
    const source = read(path);
    assert.doesNotMatch(source, /14 applications|12 en cours|douze en cours|12 in progress|twelve in progress/, path);
    assert.doesNotMatch(source, /الأربعة عشر|اثنا عشر قيد|12 قيد التطوير/, path);
  }
});

test("universe pages carry funnel counters, quote CTA, sitemap and robots", () => {
  for (const prefix of [
    "boalem",
    "dzirigpt",
    "aura",
    "finlog",
    "innovatepro",
    "projectflow",
    "dreaming",
    "control_tower",
  ]) {
    assert.equal(isFunnelEvent(`${prefix}_view`), true, prefix);
    assert.equal(isFunnelEvent(`${prefix}_quote_click`), true, prefix);
  }
  assert.equal(isFunnelEvent("universe_view"), true);
  assert.equal(isFunnelEvent("universe_app_click"), true);

  const page = read("app/universe-app-page.js");
  assert.match(page, /\/services#devis/);
  assert.match(page, /CashAppsLinks/);
  for (const id of UNIVERSE_APP_IDS) {
    assert.match(read(`app/${id}/page.js`), new RegExp(id));
    assert.match(read("app/sitemap.js"), new RegExp(`"/${id}"`));
    assert.match(read("app/robots.js"), new RegExp(`"/${id}"`));
  }
  assert.match(read("app/dahka-one-universe/page.js"), /UniverseIndexPage/);
  assert.match(read("app/sitemap.js"), /"\/dahka-one-universe"/);
  assert.match(read("app/robots.js"), /"\/dahka-one-universe"/);
});

test("funnel summary exposes universe quote rates, null without denominator", () => {
  const summary = summarizeFunnel([
    { day: "2026-12-28", event: "boalem_view", total: 10 },
    { day: "2026-12-28", event: "boalem_quote_click", total: 2 },
    { day: "2026-12-28", event: "universe_view", total: 4 },
    { day: "2026-12-28", event: "universe_app_click", total: 1 },
  ]);
  assert.equal(summary.rates.boalem_quote_per_view, 20);
  assert.equal(summary.rates.universe_app_click_per_view, 25);
  assert.equal(summary.rates.dreaming_quote_per_view, null);
});
