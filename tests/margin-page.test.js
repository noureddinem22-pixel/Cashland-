import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MARGIN_COPY, getMarginCopy } from "../lib/margin/copy.js";
import { MARGIN_FIELDS, MARGIN_PRESETS } from "../lib/margin/engine.js";
import { buildMarginJsonLd, serializeJsonLd } from "../lib/marketing/structured-data.js";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";

const ORIGINAL_SITE_URL = process.env.SITE_URL;

afterEach(() => {
  if (ORIGINAL_SITE_URL === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = ORIGINAL_SITE_URL;
});

const FLAG_CODES = [
  "NEGATIVE_MARGIN",
  "THIN_MARGIN",
  "HIGH_RETURNS",
  "ADS_ABOVE_BREAKEVEN",
  "FEES_ABOVE_REVENUE",
  "BELOW_TARGET",
];

const FIELD_ERROR_CODES = [
  "MARGIN_FIELD_REQUIRED",
  "MARGIN_FIELD_INVALID",
  "MARGIN_FIELD_RANGE",
  "MARGIN_CURRENCY_INVALID",
];

function shape(value) {
  if (Array.isArray(value)) {
    return ["array", value.length ? shape(value[0]) : null];
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, shape(value[key])]),
    );
  }
  return typeof value;
}

function strings(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(strings);
  }
  return [];
}

test("FR, EN and AR copy expose exactly the same keys", () => {
  const reference = JSON.stringify(shape(MARGIN_COPY.fr));
  assert.equal(JSON.stringify(shape(MARGIN_COPY.en)), reference);
  assert.equal(JSON.stringify(shape(MARGIN_COPY.ar)), reference);
});

test("copy covers every field, group, preset, flag and error code with non-empty text", () => {
  for (const [locale, copy] of Object.entries(MARGIN_COPY)) {
    for (const field of MARGIN_FIELDS) {
      assert.ok(copy.fields[field.name]?.label, `${locale}.fields.${field.name}`);
      assert.ok(copy.fields[field.name]?.hint, `${locale}.fields.${field.name}.hint`);
      assert.ok(copy.groups[field.group], `${locale}.groups.${field.group}`);
    }
    for (const id of Object.keys(MARGIN_PRESETS)) {
      assert.ok(copy.presets[id]?.label, `${locale}.presets.${id}`);
      assert.ok(copy.presets[id]?.hint, `${locale}.presets.${id}.hint`);
    }
    for (const code of FLAG_CODES) {
      assert.ok(copy.flags[code], `${locale}.flags.${code}`);
    }
    for (const code of FIELD_ERROR_CODES) {
      assert.ok(copy.fieldErrors[code], `${locale}.fieldErrors.${code}`);
    }
    assert.ok(copy.assumptions.length >= 4, `${locale}.assumptions`);
    const all = strings(copy);
    assert.ok(
      all.every((text) => text.trim().length > 0),
      `${locale} empty string`,
    );
  }
});

test("Arabic copy is Arabic and avoids Moroccan Darija markers", () => {
  const arabic = MARGIN_COPY.ar;
  assert.match(arabic.title, /[\u0600-\u06FF]/);
  assert.doesNotMatch(JSON.stringify(arabic), /واخا|دابا|ديالك|بزاف مزيان|شحال هادا/);
});

test("Darija locale reuses the Arabic copy instead of French", () => {
  assert.equal(getMarginCopy("dz"), getMarginCopy("ar"));
  assert.equal(getMarginCopy("xx"), MARGIN_COPY.fr);
});

test("JSON-LD exposes a factual free SoftwareApplication with no fake ratings", () => {
  const jsonLd = buildMarginJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "fr",
  });
  const serialized = serializeJsonLd(jsonLd);
  const appNode = jsonLd["@graph"].find(
    (node) => node["@type"] === "SoftwareApplication",
  );
  assert.ok(appNode);
  assert.equal(appNode.name, "Marge Nette");
  assert.equal(appNode.applicationCategory, "FinanceApplication");
  assert.equal(appNode.isAccessibleForFree, true);
  assert.equal(appNode.offers.price, "0");
  assert.equal(appNode.offers.priceCurrency, "EUR");
  assert.equal(appNode.url, "https://boalem.example.com/marge");
  assert.doesNotMatch(serialized, /aggregateRating|ratingValue|reviewCount/i);

  const breadcrumb = jsonLd["@graph"].find((node) => node["@type"] === "BreadcrumbList");
  assert.deepEqual(
    breadcrumb.itemListElement.map((item) => item.name),
    ["DAHKA IA", "Applications", "Marge Nette"],
  );
});

test("/marge is indexable, in the sitemap and linked from /services", () => {
  process.env.SITE_URL = "https://boalem.example.com";
  const r = robots();
  assert.ok(r.rules[0].allow.includes("/marge"));
  assert.deepEqual(r.rules[0].disallow, ["/api/"]);

  const urls = sitemap().map((entry) => entry.url);
  assert.equal(
    urls.filter((url) => url === "https://boalem.example.com/marge").length,
    1,
  );

  const servicesSrc = readFileSync(
    new URL("../app/services/page.js", import.meta.url),
    "utf8",
  );
  assert.match(servicesSrc, /href="\/marge"/);
});

test("the page and client keep the local, no-upload contract", () => {
  const pageSrc = readFileSync(new URL("../app/marge/page.js", import.meta.url), "utf8");
  assert.match(pageSrc, /canonical: "\/marge"/);
  assert.match(pageSrc, /index: true/);
  assert.match(pageSrc, /buildMarginJsonLd/);

  const clientSrc = readFileSync(
    new URL("../app/marge/margin-client.js", import.meta.url),
    "utf8",
  );
  assert.match(clientSrc, /calculateMargin/);
  assert.match(clientSrc, /aria-live/);
  assert.doesNotMatch(clientSrc, /https?:\/\//);
  assert.doesNotMatch(clientSrc, /sk_live_|sk_test_|buy\.stripe\.com/);
  assert.doesNotMatch(clientSrc, /fetch\(/);

  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.mn-grid/);
  assert.match(css, /\.mn-headline/);
});
