import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  PASSPORT_DIMENSIONS,
  PASSPORT_WEIGHTS,
  TRUST_PASSPORT_COPY,
  TRUST_PASSPORT_ES_PATH,
  TRUST_PASSPORT_PATH,
  TRUST_PASSPORT_PT_PATH,
  assessTrustPassport,
  getTrustPassportCopy,
} from "../lib/trust-passport.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

const ALL_READY = Object.fromEntries(
  PASSPORT_DIMENSIONS.map((dimension) => [dimension, 2]),
);
const ALL_ABSENT = Object.fromEntries(
  PASSPORT_DIMENSIONS.map((dimension) => [dimension, 0]),
);

test("trust passport engine is deterministic, weighted and capped honestly", () => {
  const total = Object.values(PASSPORT_WEIGHTS).reduce((a, b) => a + b, 0);
  assert.equal(total, 100);

  const ready = assessTrustPassport({ answers: ALL_READY, language: "es" });
  assert.deepEqual(ready, assessTrustPassport({ answers: ALL_READY, language: "es" }));
  assert.equal(ready.score, 100);
  assert.equal(ready.levelId, "pret-declare");
  assert.equal(ready.gaps.length, 0);
  assert.equal(ready.offerId, "surveillance");
  assert.equal(ready.productHref, "/es/commerce-guardian");
  assert.equal(ready.selfDeclared, true);
  assert.equal(ready.certification, false);
  assert.equal(ready.generatedByModel, false);
  assert.equal(ready.revenuePromised, false);
  assert.equal(ready.pricesEur.pilot, 149);
  assert.equal(ready.pricesEur.proofflow, 49);

  const absent = assessTrustPassport({ answers: ALL_ABSENT });
  assert.equal(absent.score, 0);
  assert.equal(absent.levelId, "debut");
  assert.deepEqual(absent.criticalMissing, ["catalogue", "evidence", "compliance"]);
  assert.equal(absent.gaps[0].dimension, "catalogue");

  // Tout prêt sauf conformité absente : score brut 85, plafonné à 59,
  // jamais « prêt » sans dimension critique.
  const capped = assessTrustPassport({
    answers: { ...ALL_READY, compliance: 0 },
  });
  assert.equal(capped.rawScore, 85);
  assert.equal(capped.score, 59);
  assert.equal(capped.capped, true);
  assert.equal(capped.levelId, "en-preparation");
  assert.equal(capped.offerId, "quote");

  const evidenceGap = assessTrustPassport({
    answers: { ...ALL_READY, evidence: 1 },
  });
  assert.equal(evidenceGap.offerId, "proofflow");

  const fallback = assessTrustPassport({
    answers: { catalogue: 9 },
    market: "??",
    language: "??",
  });
  assert.equal(fallback.answers.catalogue, 0);
  assert.equal(fallback.market, "autre");
  assert.equal(fallback.language, "fr");
});

test("trust passport copy has FR/EN/AR/ES/PT parity and honest limits", () => {
  const fr = Object.keys(getTrustPassportCopy("fr")).sort();
  for (const locale of ["en", "ar", "dz", "es", "pt"]) {
    assert.deepEqual(Object.keys(getTrustPassportCopy(locale)).sort(), fr, locale);
  }
  assert.equal(TRUST_PASSPORT_PATH, "/trust-passport");
  assert.equal(TRUST_PASSPORT_ES_PATH, "/es/pasaporte-confianza");
  assert.equal(TRUST_PASSPORT_PT_PATH, "/pt/passaporte-confianca");
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = TRUST_PASSPORT_COPY[locale];
    assert.equal(Object.keys(copy.dimensions).length, 6, locale);
    assert.equal(Object.keys(copy.actions).length, 6, locale);
    const all = JSON.stringify(copy);
    assert.match(all, /149 €|€149/, locale);
    assert.match(all, /49 €|€49/, locale);
    assert.match(all, /0,00 €|€0\.00/, locale);
    assert.doesNotMatch(all, /buy\.stripe\.com/, locale);
  }
});

test("trust passport pages, sitemap, robots, funnel and integrations are wired", () => {
  const page = readFileSync(
    new URL("../app/trust-passport/page.js", import.meta.url),
    "utf8",
  );
  assert.match(page, /passport_view/);
  assert.match(page, /passport_fonds_click/);
  assert.match(page, /\/generer-fonds/);
  assert.match(page, /\/systeme-revenus/);
  assert.match(page, /\/dahka-one-universe/);
  assert.match(page, /\/entreprises/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML/);
  assert.doesNotMatch(page, /buy\.stripe\.com/);

  const universe = readFileSync(
    new URL("../app/universe-app-page.js", import.meta.url),
    "utf8",
  );
  assert.match(universe, /\/trust-passport/);

  const entreprises = readFileSync(
    new URL("../lib/enterprise-tools.js", import.meta.url),
    "utf8",
  );
  assert.match(entreprises, /DAHKA Trust Passport/);
  assert.match(entreprises, /\/trust-passport/);

  const urls = sitemap().map((entry) => entry.url);
  for (const path of [
    "/trust-passport",
    "/es/pasaporte-confianza",
    "/pt/passaporte-confianca",
  ]) {
    assert.ok(urls.some((url) => url.endsWith(path)), path);
    assert.ok(robots().rules[0].allow.includes(path), path);
  }

  for (const event of [
    "passport_view",
    "passport_assessment",
    "passport_test_click",
    "passport_quote_click",
    "passport_fonds_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-27", event: "passport_view", total: 20 },
    { day: "2026-12-27", event: "passport_assessment", total: 10 },
    { day: "2026-12-27", event: "passport_test_click", total: 5 },
    { day: "2026-12-27", event: "passport_quote_click", total: 2 },
  ]);
  assert.equal(summary.rates.passport_assessment_per_view, 50);
  assert.equal(summary.rates.passport_test_per_view, 25);
  assert.equal(summary.rates.passport_quote_per_view, 10);
});
