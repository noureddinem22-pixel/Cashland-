import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import {
  CONTENT_LOCALES,
  TRANSLATED_ROUTES,
  canonicalPath,
  getTranslatedCluster,
  hreflangLanguages,
  localizedPath,
  normalizePath,
  resolvePathLocale,
} from "../lib/i18n/translated-routes.js";

const root = new URL("../", import.meta.url);
const pageFile = (path) => new URL(`app${path}/page.js`, root);

test("every translated route has a page file on disk", () => {
  for (const cluster of TRANSLATED_ROUTES) {
    for (const lang of Object.keys(cluster)) {
      assert.ok(existsSync(pageFile(cluster[lang])), `missing page for ${lang}: ${cluster[lang]}`);
    }
  }
});

test("each localized page is declared in the table (no drift with the filesystem)", () => {
  const declared = new Set(TRANSLATED_ROUTES.flatMap((cluster) => Object.values(cluster)));
  for (const lang of ["es", "pt", "en", "ar"]) {
    const dir = new URL(`app/${lang}/`, root);
    for (const slug of readdirSync(dir)) {
      const file = new URL(`${slug}/page.js`, dir);
      if (!existsSync(file)) continue;
      const source = readFileSync(file, "utf8");
      const base = /from\s+"\.\.\/\.\.\/([^"]+)\/page\.js"/.exec(source);
      const esPath = `/${lang}/${slug}`;
      assert.ok(declared.has(esPath), `${esPath} exists but is missing from TRANSLATED_ROUTES`);
      if (base) {
        assert.ok(
          getTranslatedCluster(`/${base[1]}`),
          `/${base[1]} is translated by ${esPath} but has no cluster`,
        );
      }
    }
  }
});

test("a path belongs to one cluster only and declares the same hreflang set everywhere", () => {
  const seen = new Map();
  for (const cluster of TRANSLATED_ROUTES) {
    for (const path of Object.values(cluster)) {
      assert.equal(seen.get(path), undefined, `${path} is declared twice`);
      seen.set(path, cluster);
    }
    const reference = JSON.stringify(hreflangLanguages(cluster.fr));
    for (const path of Object.values(cluster)) {
      assert.equal(JSON.stringify(hreflangLanguages(path)), reference);
    }
  }
});

test("hreflang sets are reciprocal and x-default points at French", () => {
  for (const cluster of TRANSLATED_ROUTES) {
    const languages = hreflangLanguages(cluster.fr);
    assert.equal(languages["x-default"], cluster.fr);
    // Clusters need not be complete: the money page ships fr/en/ar while the
    // marketing pages ship fr/es/pt. Every declared language must be reciprocal.
    assert.deepEqual(Object.keys(languages).sort(), [...Object.keys(cluster), "x-default"].sort());
    for (const [lang, path] of Object.entries(cluster)) {
      assert.equal(languages[lang], path);
      assert.equal(resolvePathLocale(path), lang);
    }
  }
});

test("absolute hreflang values are prefixed exactly once", () => {
  const languages = hreflangLanguages("/commerce-guardian", {
    siteUrl: "https://example.com/",
    absolute: true,
  });
  assert.equal(languages.fr, "https://example.com/commerce-guardian");
  assert.equal(languages.es, "https://example.com/es/commerce-guardian");
  assert.equal(languages["x-default"], "https://example.com/commerce-guardian");
});

test("path locale resolution respects segment boundaries", () => {
  assert.equal(resolvePathLocale("/es/commerce-guardian"), "es");
  assert.equal(resolvePathLocale("/pt/commerce-guardian/"), "pt");
  assert.equal(resolvePathLocale("/en/guides"), "en");
  assert.equal(resolvePathLocale("/commerce-guardian"), "fr");
  assert.equal(resolvePathLocale("/entreprises"), "fr");
  assert.equal(resolvePathLocale("/espagne"), "fr");
  assert.equal(resolvePathLocale(""), "fr");
});

test("canonical path is the same page in its own language", () => {
  assert.equal(canonicalPath("/es/commerce-guardian"), "/es/commerce-guardian");
  assert.equal(canonicalPath("/pt/auditoria-finalizacao"), "/pt/auditoria-finalizacao");
  assert.equal(canonicalPath("/pricing"), "/pricing");
  assert.equal(normalizePath("commerce-guardian?x=1#y"), "/commerce-guardian");
});

test("content locales cover French, English, Spanish, Portuguese and Arabic", () => {
  assert.deepEqual([...CONTENT_LOCALES], ["fr", "en", "es", "pt", "ar"]);
});

test("the money page exposes a canonical URL per language, never a dead link", () => {
  // Every locale that owns pricing copy also owns an indexable URL: a market
  // that can be charged must have a page Google can rank.
  assert.equal(localizedPath("/pricing", "fr"), "/pricing");
  assert.equal(localizedPath("/pricing", "en"), "/en/pricing");
  assert.equal(localizedPath("/pricing", "es"), "/es/precios");
  assert.equal(localizedPath("/pricing", "pt"), "/pt/precos");
  assert.equal(localizedPath("/pricing", "ar"), "/ar/tarifs");
  // Darija has copy but no URL of its own, so it must stay on the French page.
  assert.equal(localizedPath("/pricing", "dz"), "/pricing");
  assert.equal(localizedPath("/unknown", "ar"), "/unknown");
  // The Darija copy exists but has no URL of its own, so it stays on the French
  // canonical instead of claiming a translation the site does not serve.
  assert.equal(canonicalPath("/pricing"), "/pricing");
  assert.equal(canonicalPath("/ar/tarifs"), "/ar/tarifs");
  assert.equal(canonicalPath("/en/pricing"), "/en/pricing");
});

test("localized money pages forward query strings and pin their language", () => {
  // `?currency=aed` and the checkout return status travel in searchParams. A
  // wrapper that only forced the locale silently served EUR JSON-LD on the
  // Arabic page, so the contract is asserted on the source itself.
  for (const [path, locale] of [
    ["/en/pricing", "en"],
    ["/es/precios", "es"],
    ["/pt/precos", "pt"],
    ["/ar/tarifs", "ar"],
  ]) {
    const source = readFileSync(new URL(`app${path}/page.js`, root), "utf8");
    assert.match(source, /<PricingPage \{\.\.\.props\} forcedLocale=/, `${path} drops props`);
    assert.match(source, new RegExp(`forcedLocale="${locale}"`), `${path} forces ${locale}`);
    assert.match(
      source,
      new RegExp(`baseMetadata\\(\\{ forcedLocale: "${locale}" \\}\\)`),
      `${path} metadata ignores its locale`,
    );
  }
});

test("the pricing canonical is the path served, not the language detected", () => {
  // Live i18n:audit caught /pricing declaring /en/pricing as canonical, because
  // the detected locale followed the crawler country. A canonical may only
  // depend on the URL (forcedLocale), never on a cookie or a geo header.
  const source = readFileSync(new URL("app/pricing/page.js", root), "utf8");
  const canonical = /const canonical =([\s\S]{0,200}?);\n/.exec(source) || [];
  assert.match(String(canonical[1]), /forcedLocale/, "canonical must key on forcedLocale");
  assert.doesNotMatch(
    String(canonical[1]),
    /\blocale\b/,
    "canonical must not key on the detected locale",
  );
  assert.match(String(canonical[1]), /"\/pricing"/, "the base path stays self-canonical");
});
