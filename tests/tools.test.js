import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOOLS_COPY, getToolsCopy } from "../lib/tools/copy.js";
import { TOOL_DEFINITIONS, getTool, listTools } from "../lib/tools/registry.js";
import { buildToolsJsonLd, serializeJsonLd } from "../lib/marketing/structured-data.js";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";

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

test("the tools registry is unique and complete", () => {
  const slugs = TOOL_DEFINITIONS.map((tool) => tool.slug);
  const paths = TOOL_DEFINITIONS.map((tool) => tool.path);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.equal(new Set(paths).size, paths.length);
  assert.deepEqual(slugs, [
    "marge",
    "tva",
    "roas",
    "nexus-business-ai",
    "nexus-repair-ai",
    "prix-de-vente",
    "cod",
    "commission-affiliation",
    "objectif-ca",
    "cac-ltv",
  ]);

  for (const tool of TOOL_DEFINITIONS) {
    assert.match(tool.path, /^\/[a-z0-9-]+$/);
    assert.ok(tool.name.trim().length > 0);
    for (const locale of ["fr", "en", "ar", "dz"]) {
      const copy = tool.copy(locale);
      assert.ok(copy.title.trim().length > 0, `${tool.slug}.${locale}.title`);
      assert.ok(copy.lead.trim().length > 0, `${tool.slug}.${locale}.lead`);
      assert.ok(
        copy.metaDescription.trim().length > 40,
        `${tool.slug}.${locale}.metaDescription`,
      );
    }
  }

  assert.equal(getTool("tva").name, "TVA CLAIRE");
  assert.equal(getTool("unknown"), null);
  assert.equal(listTools("en")[0].name, "MARGE NETTE");
  assert.equal(getTool("roas").name, "ROAS CLAIRE");
  for (const tool of listTools("fr")) {
    assert.ok(tool.module);
    assert.ok(tool.api);
    assert.ok(tool.docs);
  }
});

test("hub copy exists in FR, EN, AR and DZ with identical structure", () => {
  const reference = JSON.stringify(shape(TOOLS_COPY.fr));
  for (const locale of ["en", "ar", "dz"]) {
    assert.equal(JSON.stringify(shape(TOOLS_COPY[locale])), reference, locale);
  }
  assert.equal(getToolsCopy("xx"), TOOLS_COPY.fr);
  for (const copy of Object.values(TOOLS_COPY)) {
    assert.ok(copy.categories.commerce.trim().length > 0);
    assert.ok(copy.categories.facturation.trim().length > 0);
    assert.ok(copy.categories.marketing.trim().length > 0);
    assert.ok(copy.categories.vente.trim().length > 0);
    assert.ok(copy.disclaimer.trim().length > 80);
  }
});

test("tools JSON-LD lists every free application without fake ratings", () => {
  const jsonLd = buildToolsJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "fr",
  });
  const list = jsonLd["@graph"].find((node) => node["@type"] === "ItemList");
  assert.equal(list.numberOfItems, 10);
  assert.deepEqual(
    list.itemListElement.map((entry) => entry.url),
    [
      "https://boalem.example.com/marge",
      "https://boalem.example.com/tva",
      "https://boalem.example.com/roas",
      "https://boalem.example.com/nexus-business-ai",
      "https://boalem.example.com/nexus-repair-ai",
      "https://boalem.example.com/prix-de-vente",
      "https://boalem.example.com/cod",
      "https://boalem.example.com/commission-affiliation",
      "https://boalem.example.com/objectif-ca",
      "https://boalem.example.com/cac-ltv",
    ],
  );
  for (const entry of list.itemListElement) {
    assert.equal(entry.item.isAccessibleForFree, true);
    assert.equal(entry.item.offers.price, "0");
  }
  assert.doesNotMatch(
    serializeJsonLd(jsonLd),
    /aggregateRating|ratingValue|reviewCount/i,
  );
});

test("/outils is indexable, in robots and sitemap, and links every tool", () => {
  process.env.SITE_URL = "https://boalem.example.com";
  assert.ok(robots().rules[0].allow.includes("/outils"));
  const urls = sitemap().map((entry) => entry.url);
  assert.equal(
    urls.filter((url) => url === "https://boalem.example.com/outils").length,
    1,
  );

  const pageSrc = readFileSync(new URL("../app/outils/page.js", import.meta.url), "utf8");
  assert.match(pageSrc, /canonical: "\/outils"/);
  assert.match(pageSrc, /index: true/);
  assert.match(pageSrc, /buildToolsJsonLd/);
  assert.match(pageSrc, /listTools/);
  assert.match(pageSrc, /page="outils"/);
  assert.doesNotMatch(pageSrc, /fetch\(/);
});

test("the calculators link back to the hub and the hub is in services", () => {
  const marginSrc = readFileSync(
    new URL("../app/marge/page.js", import.meta.url),
    "utf8",
  );
  const tvaSrc = readFileSync(new URL("../app/tva/page.js", import.meta.url), "utf8");
  const servicesSrc = readFileSync(
    new URL("../app/services/page.js", import.meta.url),
    "utf8",
  );
  for (const source of [marginSrc, tvaSrc, servicesSrc]) {
    assert.match(source, /href="\/outils"/);
  }
});
