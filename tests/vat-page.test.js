import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VAT_COPY, getVatCopy } from "../lib/vat/copy.js";
import { buildVatJsonLd, serializeJsonLd } from "../lib/marketing/structured-data.js";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";

const ORIGINAL_SITE_URL = process.env.SITE_URL;

afterEach(() => {
  if (ORIGINAL_SITE_URL === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = ORIGINAL_SITE_URL;
});

const FIELD_ERROR_CODES = [
  "VAT_FIELD_REQUIRED",
  "VAT_FIELD_INVALID",
  "VAT_FIELD_RANGE",
  "VAT_CURRENCY_INVALID",
  "VAT_BASIS_INVALID",
  "VAT_ROUNDING_INVALID",
  "VAT_LINES_REQUIRED",
  "VAT_TOO_MANY_LINES",
];

function shape(value) {
  if (Array.isArray(value)) return ["array", value.length];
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

test("FR, EN and AR copy expose exactly the same keys and FAQ length", () => {
  const reference = JSON.stringify(shape(VAT_COPY.fr));
  assert.equal(JSON.stringify(shape(VAT_COPY.en)), reference);
  assert.equal(JSON.stringify(shape(VAT_COPY.ar)), reference);
  assert.ok(VAT_COPY.fr.faq.length >= 5);
  assert.equal(VAT_COPY.en.faq.length, VAT_COPY.fr.faq.length);
  assert.equal(VAT_COPY.ar.faq.length, VAT_COPY.fr.faq.length);
});

test("copy covers every error code with non-empty text", () => {
  for (const [locale, copy] of Object.entries(VAT_COPY)) {
    for (const code of FIELD_ERROR_CODES) {
      assert.ok(copy.fieldErrors[code], `${locale}.fieldErrors.${code}`);
    }
    assert.ok(
      strings(copy).every((text) => text.trim().length > 0),
      locale,
    );
    for (const item of copy.faq) {
      assert.ok(item.q.trim().length > 10, `${locale} question`);
      assert.ok(item.a.trim().length > 30, `${locale} answer`);
    }
  }
});

test("French FAQ answers carry factual VAT arithmetic and rates", () => {
  const faq = VAT_COPY.fr.faq.map((item) => `${item.q} ${item.a}`).join(" ");
  assert.match(faq, /20\s?%/);
  assert.match(faq, /5,5\s?%/);
  assert.match(faq, /2,1\s?%/);
  assert.match(faq, /120 ÷ 1,20|120 \/ 1,20/);
  assert.match(faq, /293 B/);
});

test("Arabic copy uses Arabic script and avoids Moroccan Darija markers", () => {
  assert.match(VAT_COPY.ar.title, /[\u0600-\u06FF]/);
  assert.doesNotMatch(
    JSON.stringify(VAT_COPY.ar),
    /واخا|دابا|ديالك|بزاف مزيان|شحال هادا/,
  );
});

test("Darija locale reuses the Arabic copy", () => {
  assert.equal(getVatCopy("dz"), getVatCopy("ar"));
  assert.equal(getVatCopy("xx"), VAT_COPY.fr);
});

test("JSON-LD exposes a free calculator and a visible FAQ, with no fake ratings", () => {
  const jsonLd = buildVatJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "fr",
  });
  const serialized = serializeJsonLd(jsonLd);

  const appNode = jsonLd["@graph"].find(
    (node) => node["@type"] === "SoftwareApplication",
  );
  assert.equal(appNode.name, "TVA CLAIRE");
  assert.equal(appNode.isAccessibleForFree, true);
  assert.equal(appNode.offers.price, "0");
  assert.equal(appNode.url, "https://boalem.example.com/tva");

  const faqNode = jsonLd["@graph"].find((node) => node["@type"] === "FAQPage");
  assert.equal(faqNode.mainEntity.length, VAT_COPY.fr.faq.length);
  assert.deepEqual(
    faqNode.mainEntity.map((entry) => entry.name),
    VAT_COPY.fr.faq.map((item) => item.q),
  );
  assert.equal(faqNode.mainEntity[0].acceptedAnswer.text, VAT_COPY.fr.faq[0].a);

  assert.doesNotMatch(serialized, /aggregateRating|ratingValue|reviewCount/i);
});

test("/tva is allowed in robots, in the sitemap and linked from other pages", () => {
  process.env.SITE_URL = "https://boalem.example.com";
  assert.ok(robots().rules[0].allow.includes("/tva"));
  const urls = sitemap().map((entry) => entry.url);
  assert.equal(urls.filter((url) => url === "https://boalem.example.com/tva").length, 1);

  const servicesSrc = readFileSync(
    new URL("../app/services/page.js", import.meta.url),
    "utf8",
  );
  assert.match(servicesSrc, /href="\/tva"/);

  const marginSrc = readFileSync(
    new URL("../app/marge/page.js", import.meta.url),
    "utf8",
  );
  assert.match(marginSrc, /href="\/tva"/);
});

test("the page and client keep the local, no-upload contract", () => {
  const pageSrc = readFileSync(new URL("../app/tva/page.js", import.meta.url), "utf8");
  assert.match(pageSrc, /canonical: "\/tva"/);
  assert.match(pageSrc, /index: true/);
  assert.match(pageSrc, /buildVatJsonLd/);
  assert.match(pageSrc, /copy\.faq\.map/);

  const clientSrc = readFileSync(
    new URL("../app/tva/vat-client.js", import.meta.url),
    "utf8",
  );
  assert.match(clientSrc, /calculateVat/);
  assert.match(clientSrc, /buildVatCsv/);
  assert.doesNotMatch(clientSrc, /https?:\/\//);
  assert.doesNotMatch(clientSrc, /sk_live_|sk_test_|buy\.stripe\.com/);
  assert.doesNotMatch(clientSrc, /fetch\(/);

  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.vt-card/);
  assert.match(css, /\.vt-faq/);
});
