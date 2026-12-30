import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import {
  CONTENT_LOCALES,
  TRANSLATED_ROUTES,
  canonicalPath,
  getTranslatedCluster,
  hreflangLanguages,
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
  for (const lang of ["es", "pt"]) {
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
    const languages = hreflangLanguages(cluster.es);
    assert.equal(languages["x-default"], cluster.fr);
    assert.equal(languages.fr, cluster.fr);
    assert.equal(languages.es, cluster.es);
    assert.equal(languages.pt, cluster.pt);
    for (const value of Object.values(languages)) {
      assert.equal(resolvePathLocale(value), value === cluster.fr ? "fr" : resolvePathLocale(value));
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

test("content locales cover French, English, Spanish and Portuguese", () => {
  assert.deepEqual([...CONTENT_LOCALES], ["fr", "en", "es", "pt"]);
});
