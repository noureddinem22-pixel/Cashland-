import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";
import { boalemJsonLd, boalemMetadata } from "../lib/boalem/page-meta.js";
import {
  BRAND,
  HUMOR,
  MODES,
  PERSONAS,
  PROVERBS,
  SCRIPTS,
  SOURCES,
  UI,
  WILAYAS,
} from "../lib/boalem/content.js";

const PAGE = new URL("../app/boalem/page.js", import.meta.url);

test("the page is indexable, canonical and advertised in the sitemap and robots", async () => {
  const metadata = boalemMetadata();
  assert.equal(metadata.alternates.canonical, "/boalem");
  assert.equal(metadata.robots.index, true);
  assert.ok(metadata.title.includes("BOALEM"));
  assert.ok(metadata.description.length > 80);

  const entries = sitemap();
  const entry = entries.find((item) => item.url.endsWith("/boalem"));
  assert.ok(entry, "sitemap entry");
  assert.equal(entry.changeFrequency, "monthly");
  assert.ok(entry.priority > 0);

  const allow = robots().rules[0].allow;
  assert.ok(allow.includes("/boalem"), "robots allow");
});

test("JSON-LD is absolute, free and never invents a rating", () => {
  const jsonLd = boalemJsonLd("https://example.test");
  const serialized = JSON.stringify(jsonLd);
  assert.doesNotMatch(serialized, /aggregateRating|ratingValue|reviewCount/i);
  const nodes = jsonLd["@graph"];
  const app = nodes.find((node) => node["@type"] === "WebApplication");
  assert.equal(app.url, "https://example.test/boalem");
  assert.equal(app.offers.price, "0");
  assert.deepEqual(app.inLanguage, ["ar-DZ", "fr"]);
  assert.equal(app.isAccessibleForFree, true);
  for (const node of nodes) {
    if (node.url) assert.match(node.url, /^https:\/\//);
    for (const item of node.itemListElement || []) {
      assert.match(item.item, /^https:\/\//);
    }
  }
});

test("every UI string exists in Arabic and in French", () => {
  for (const [key, value] of Object.entries(UI)) {
    assert.equal(typeof value.ar, "string", `${key} ar`);
    assert.equal(typeof value.fr, "string", `${key} fr`);
    assert.ok(value.ar.trim().length > 0, `${key} ar empty`);
    assert.ok(value.fr.trim().length > 0, `${key} fr empty`);
  }
});

test("modes, personas, scripts and humour options are complete", () => {
  assert.ok(MODES.length >= 5);
  for (const mode of MODES) {
    assert.ok(mode.id && mode.ar && mode.fr, mode.id);
    assert.ok(mode.helpAr && mode.helpFr, mode.id);
    assert.ok(mode.placeholderAr && mode.placeholderFr, mode.id);
    assert.ok(mode.suggestions.length > 0, mode.id);
  }
  for (const item of [...PERSONAS, ...SCRIPTS, ...HUMOR]) {
    assert.ok(item.id && item.ar && item.fr, item.id);
  }
});

test("the 69 wilayas and the cited proverbs are the only 'facts' published", () => {
  assert.equal(WILAYAS.length, 69);
  assert.equal(new Set(WILAYAS).size, 69);
  assert.equal(PROVERBS.length, 3);
  for (const proverb of PROVERBS) {
    assert.ok(proverb.text.length > 3, proverb.id);
    assert.ok(proverb.latin && proverb.meaning && proverb.fr && proverb.example, proverb.id);
    assert.equal(Number.isInteger(proverb.page), true, proverb.id);
  }
  assert.match(SOURCES.proverbs.url, /^https:\/\//);
  assert.match(SOURCES.wilayas.url, /^https:\/\//);
  assert.match(SOURCES.wilayas.label, /Journal officiel/);
});

test("the page renders the app in Arabic and keeps a no-JavaScript fallback", async () => {
  const source = await readFile(PAGE, "utf8");
  assert.match(source, /import "\.\/boalem\.css"/);
  assert.match(source, /<BoalemApp \/>/);
  assert.match(source, /lang="ar-DZ"/);
  assert.match(source, /dir="rtl"/);
  assert.match(source, /<noscript>/);
  assert.match(source, /application\/ld\+json/);
});

test("the brand path is the advertised one", () => {
  assert.equal(BRAND.path, "/boalem");
});
