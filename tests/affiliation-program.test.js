import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AFFILIATION_COPY,
  AFFILIATION_PATH,
  getAffiliationCopy,
} from "../lib/affiliation.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("affiliation copy has FR/EN/AR parity and stays prepared, not active", () => {
  const fr = Object.keys(getAffiliationCopy("fr")).sort();
  assert.deepEqual(Object.keys(getAffiliationCopy("en")).sort(), fr);
  assert.deepEqual(Object.keys(getAffiliationCopy("ar")).sort(), fr);
  assert.deepEqual(Object.keys(getAffiliationCopy("dz")).sort(), fr);
  assert.equal(AFFILIATION_PATH, "/affiliation");
  for (const locale of ["fr", "en", "ar"]) {
    const copy = AFFILIATION_COPY[locale];
    const all = JSON.stringify(copy);
    assert.match(all, /149 €|€149/);
    assert.equal(copy.howSteps.length, 3);
    // Aucun taux de commission inventé, aucune promesse de revenu
    // (les négations honnêtes « aucun revenu garanti » sont retirées avant).
    const scrubbed = all
      .replace(/100\s*%/g, "")
      .replace(/Aucun revenu n'est garanti/g, "")
      .replace(/No income is guaranteed/g, "")
      .replace(/لا دخل مضمون/g, "");
    assert.doesNotMatch(scrubbed, /\d+\s*%|garanti|guaranteed|مضمون/i);
  }
  assert.match(AFFILIATION_COPY.fr.eyebrow, /pas encore actif/);
  assert.match(AFFILIATION_COPY.en.eyebrow, /not yet active/);
  assert.match(AFFILIATION_COPY.fr.lead, /aucune commission n'est promise/);
  assert.match(AFFILIATION_COPY.fr.disclosureBody, /signalé comme tel/);
  assert.match(AFFILIATION_COPY.fr.conditionsBody, /Aucun revenu n'est garanti/);
});

test("affiliation page, sitemap, robots and funnel events are wired", () => {
  const page = readFileSync(
    new URL("../app/affiliation/page.js", import.meta.url),
    "utf8",
  );
  assert.match(page, /affiliation_view/);
  assert.match(page, /affiliation_partner_click/);
  assert.match(page, /affiliation_disclosure_click/);
  assert.match(page, /\/partenaires/);
  assert.match(page, /\/transparence-affiliation/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML/);
  // Aucun lien d'affiliation suivi écrit à la main dans la page.
  assert.doesNotMatch(page, /[?&](ref|aff|utm_)=/);

  const urls = sitemap().map((entry) => entry.url);
  assert.ok(urls.some((url) => url.endsWith("/affiliation")));
  assert.ok(robots().rules[0].allow.includes("/affiliation"));

  for (const event of [
    "affiliation_view",
    "affiliation_partner_click",
    "affiliation_test_click",
    "affiliation_disclosure_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-27", event: "affiliation_view", total: 20 },
    { day: "2026-12-27", event: "affiliation_partner_click", total: 5 },
    { day: "2026-12-27", event: "affiliation_test_click", total: 10 },
    { day: "2026-12-27", event: "affiliation_disclosure_click", total: 2 },
  ]);
  assert.equal(summary.rates.affiliation_partner_per_view, 25);
  assert.equal(summary.rates.affiliation_test_per_view, 50);
  assert.equal(summary.rates.affiliation_disclosure_per_view, 10);
});
