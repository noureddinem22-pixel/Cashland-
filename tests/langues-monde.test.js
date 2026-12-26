import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getGuardianCopy } from "../lib/commerce-guardian/copy.js";
import {
  RULE_WEIGHTS,
  getRuleMeta,
  scoreLabel,
} from "../lib/commerce-guardian/engine.js";
import { getGuardianTiers } from "../lib/commerce-guardian/tiers.js";
import { getBadgeCopy } from "../lib/commerce-guardian/badge.js";
import { buildExampleReport } from "../lib/commerce-guardian/example.js";
import { GUIDE_SLUGS } from "../lib/guides/articles.js";
import {
  GUIDE_ARTICLES_ES,
  GUIDE_SLUGS_ES,
  getGuideArticleEs,
  getGuideEsSlugForFr,
} from "../lib/guides/articles-es.js";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";

// ES/PT (26/12/2026) : routes dédiées /es et /pt, contenu réel complet,
// parité des clés prouvée, aucune langue annoncée sans contenu. Le
// sélecteur global reste FR/EN/AR/DZ tant que tout le site n'est pas traduit.

test("es/pt: copy, badge and tier key parity with FR", () => {
  const frKeys = Object.keys(getGuardianCopy("fr")).sort();
  const frBadge = Object.keys(getBadgeCopy("fr")).sort();
  for (const locale of ["es", "pt"]) {
    assert.deepEqual(Object.keys(getGuardianCopy(locale)).sort(), frKeys, locale);
    assert.deepEqual(Object.keys(getBadgeCopy(locale)).sort(), frBadge, locale);
    const copy = getGuardianCopy(locale);
    assert.match(copy.offerPilotTitle, /149/, locale);
    assert.match(copy.offerSubTitle, /9/, locale);
    assert.match(copy.offerSubTitle, /19/, locale);
    assert.match(copy.offerSubTitle, /29/, locale);
    assert.match(copy.offerTitle, /EUR/, locale);
    assert.ok(copy.trustBody.length > 40, locale);
    const { tiers, note } = getGuardianTiers(locale);
    assert.equal(tiers.length, 3, locale);
    const all = tiers.map((tier) => `${tier.name} ${tier.body}`).join(" ") + " " + note;
    assert.match(all, /500/, locale);
    assert.match(all, /2.?000/, locale);
    assert.match(all, /5.?000/, locale);
    for (const tier of tiers) {
      assert.match(tier.name, new RegExp(String(tier.priceEur)), `${locale} ${tier.id}`);
      assert.ok(tier.body.length > 60, `${locale} ${tier.id} body`);
    }
  }
});

test("es/pt: 14 rules and score labels translated, same score", () => {
  const frScore = buildExampleReport("fr").score;
  for (const locale of ["es", "pt"]) {
    for (const ruleId of Object.keys(RULE_WEIGHTS)) {
      const meta = getRuleMeta(ruleId, locale);
      assert.ok(meta.name.length > 0, `${locale} ${ruleId} name`);
      assert.ok(meta.message.length > 10, `${locale} ${ruleId} message`);
      assert.ok(meta.action.length > 5, `${locale} ${ruleId} action`);
      assert.equal(meta.severity, getRuleMeta(ruleId, "fr").severity);
      assert.equal(meta.weight, getRuleMeta(ruleId, "fr").weight);
    }
    assert.equal(scoreLabel(95, false, locale), "Excelente", locale);
    assert.notEqual(scoreLabel(95, true, locale), "Excelente", locale);
    const report = buildExampleReport(locale);
    assert.equal(report.score, frScore, locale);
    assert.ok(report.findings.length >= 10, locale);
  }
});

test("spanish guides mirror the three FR articles with hreflang pairing", () => {
  assert.equal(GUIDE_ARTICLES_ES.length, 3);
  assert.equal(new Set(GUIDE_SLUGS_ES).size, 3);
  for (const article of GUIDE_ARTICLES_ES) {
    assert.match(article.slug, /^[a-z0-9-]+$/);
    assert.ok(GUIDE_SLUGS.includes(article.frSlug), article.frSlug);
    assert.equal(getGuideEsSlugForFr(article.frSlug), article.slug);
    assert.ok(article.title.length > 20);
    assert.ok(article.metaDescription.length > 50);
    assert.ok(article.keywords.length >= 3);
    assert.ok(article.sections.length >= 4);
    assert.equal(getGuideArticleEs(article.slug), article);
  }
  assert.equal(getGuideArticleEs("desconocido"), null);
  assert.equal(getGuideEsSlugForFr("inconnu"), null);
  const text = JSON.stringify(GUIDE_ARTICLES_ES);
  assert.match(text, /149 €/);
  assert.match(text, /14 controles/);
  assert.match(text, /navegador/);
  assert.doesNotMatch(text, /en 2 minutos/);
  assert.doesNotMatch(text, /\d+\s?% (más|de aumento)/i);
});

test("es/pt routes wired: pages, hreflang, sitemap, robots", () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  for (const [path, locale] of [
    ["app/es/commerce-guardian/page.js", "es"],
    ["app/pt/commerce-guardian/page.js", "pt"],
  ]) {
    const page = read(path);
    assert.match(page, new RegExp(`forcedLocale="${locale}"`), path);
    assert.match(page, /es: "\/es\/commerce-guardian"/, path);
    assert.match(page, /pt: "\/pt\/commerce-guardian"/, path);
    assert.match(page, /robots: \{ index: true, follow: true \}/, path);
  }
  assert.match(read("app/es/precios-commerce-guardian/page.js"), /forcedLocale="es"/);
  assert.match(read("app/pt/precos-commerce-guardian/page.js"), /forcedLocale="pt"/);
  assert.match(read("app/commerce-guardian/page.js"), /es: "\/es\/commerce-guardian"/);
  assert.match(read("app/tarifs-commerce-guardian/page.js"), /getGuardianTiers\("es"\)/);
  assert.match(read("app/tarifs-commerce-guardian/page.js"), /getGuardianTiers\("pt"\)/);
  const urls = sitemap().map((entry) => entry.url);
  for (const suffix of [
    "/es/commerce-guardian",
    "/pt/commerce-guardian",
    "/es/precios-commerce-guardian",
    "/pt/precos-commerce-guardian",
    "/es/guides",
    ...GUIDE_SLUGS_ES.map((slug) => `/es/guides/${slug}`),
  ]) {
    assert.ok(urls.some((url) => url.endsWith(suffix)), suffix);
    assert.ok(robots().rules[0].allow.some((path) => suffix.startsWith(path)), suffix);
  }
});
