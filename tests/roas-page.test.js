import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROAS_COPY, getRoasCopy } from "../lib/roas/copy.js";
import {
  buildRoasJsonLd,
  serializeJsonLd,
} from "../lib/marketing/structured-data.js";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";
import { listTools } from "../lib/tools/registry.js";

const ORIGINAL_SITE_URL = process.env.SITE_URL;

afterEach(() => {
  if (ORIGINAL_SITE_URL === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = ORIGINAL_SITE_URL;
});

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

test("FR, EN, AR and DZ copy share the same structure", () => {
  const reference = JSON.stringify(shape(ROAS_COPY.fr));
  for (const locale of ["en", "ar", "dz"]) {
    assert.equal(JSON.stringify(shape(ROAS_COPY[locale])), reference, locale);
  }
  assert.equal(getRoasCopy("xx"), ROAS_COPY.fr);
  for (const copy of Object.values(ROAS_COPY)) {
    assert.equal(copy.faq.length, 5);
    assert.ok(copy.metaTitle.includes("ROAS"));
    assert.ok(copy.metaDescription.length > 80);
    assert.ok(copy.disclaimer.length > 60);
    for (const item of copy.faq) {
      assert.ok(item.q.trim().length > 10);
      assert.ok(item.a.trim().length > 40);
    }
  }
  assert.match(ROAS_COPY.ar.faq[0].a, /[\u0600-\u06FF]/);
});

test("ROAS JSON-LD declares a free app and a real FAQ", () => {
  const jsonLd = buildRoasJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "fr",
  });
  const graph = jsonLd["@graph"];
  const page = graph.find((node) => node["@type"] === "WebPage");
  assert.equal(page.url, "https://boalem.example.com/roas");
  const app = graph.find((node) => node["@type"] === "SoftwareApplication");
  assert.equal(app.name, "ROAS CLAIRE");
  assert.equal(app.isAccessibleForFree, true);
  assert.equal(app.offers.price, "0");
  const faq = graph.find((node) => node["@type"] === "FAQPage");
  assert.equal(faq.mainEntity.length, 5);
  assert.equal(faq.mainEntity[0].name, ROAS_COPY.fr.faq[0].q);
  assert.doesNotMatch(
    serializeJsonLd(jsonLd),
    /aggregateRating|ratingValue|reviewCount/i,
  );
});

test("/roas is indexable, in the sitemap, robots and the tools hub", () => {
  process.env.SITE_URL = "https://boalem.example.com";
  assert.ok(robots().rules[0].allow.includes("/roas"));
  const urls = sitemap().map((entry) => entry.url);
  assert.equal(
    urls.filter((url) => url === "https://boalem.example.com/roas").length,
    1,
  );
  const tool = listTools("fr").find((entry) => entry.slug === "roas");
  assert.equal(tool.path, "/roas");
  assert.equal(tool.category, "marketing");
});

test("the page wires metadata, tracker, client and FAQ without network calls", () => {
  const pageSrc = readFileSync(
    new URL("../app/roas/page.js", import.meta.url),
    "utf8",
  );
  assert.match(pageSrc, /canonical: "\/roas"/);
  assert.match(pageSrc, /index: true/);
  assert.match(pageSrc, /buildRoasJsonLd/);
  assert.match(pageSrc, /page="roas"/);
  assert.match(pageSrc, /<RoasClient locale=\{locale\} \/>/);
  assert.match(pageSrc, /copy\.faq\.map/);
  assert.doesNotMatch(pageSrc, /fetch\(/);

  const clientSrc = readFileSync(
    new URL("../app/roas/roas-client.js", import.meta.url),
    "utf8",
  );
  assert.match(clientSrc, /calculateRoas/);
  assert.match(clientSrc, /buildRoasCsv/);
  assert.match(clientSrc, /data-testid="rs-roas"/);
  assert.match(clientSrc, /data-testid="rs-profit"/);
  assert.match(clientSrc, /data-testid="rs-breakeven"/);
  assert.match(clientSrc, /app_view/);
  assert.match(clientSrc, /app_export/);
  assert.doesNotMatch(clientSrc, /fetch\(/);
  assert.doesNotMatch(clientSrc, /https?:\/\//);
});
