import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NEXUS_COPY, getNexusCopy } from "../lib/nexus/copy.js";
import {
  buildNexusJsonLd,
  serializeJsonLd,
} from "../lib/marketing/structured-data.js";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";
import { TOOL_DEFINITIONS, listTools } from "../lib/tools/registry.js";

const ORIGINAL_SITE_URL = process.env.SITE_URL;

afterEach(() => {
  if (ORIGINAL_SITE_URL === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = ORIGINAL_SITE_URL;
});

test("FR, EN, AR and DZ copy share the same structure", () => {
  const reference = JSON.stringify(shape(NEXUS_COPY.fr));
  for (const locale of ["en", "ar", "dz"]) {
    assert.equal(JSON.stringify(shape(NEXUS_COPY[locale])), reference, locale);
  }
  assert.equal(getNexusCopy("xx"), NEXUS_COPY.fr);
  assert.equal(NEXUS_COPY.dz, NEXUS_COPY.ar);
  for (const copy of Object.values(NEXUS_COPY)) {
    assert.equal(copy.faq.length, 5);
    assert.ok(copy.metaTitle.includes("NEXUS BUSINESS AI"));
    assert.ok(copy.metaDescription.length > 80);
    assert.ok(copy.disclaimer.length > 60);
    assert.ok(copy.privacy.length > 60);
    assert.ok(copy.formula.length > 60);
    for (const item of copy.faq) {
      assert.ok(item.q.trim().length > 10);
      assert.ok(item.a.trim().length > 40);
    }
  }
  assert.match(NEXUS_COPY.ar.faq[0].a, /[\u0600-\u06FF]/);
});

test("NEXUS JSON-LD declares a free business app and the visible FAQ", () => {
  const jsonLd = buildNexusJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "fr",
  });
  const graph = jsonLd["@graph"];
  const page = graph.find((node) => node["@type"] === "WebPage");
  assert.equal(page.url, "https://boalem.example.com/nexus-business-ai");
  const app = graph.find((node) => node["@type"] === "SoftwareApplication");
  assert.equal(app.name, "NEXUS BUSINESS AI");
  assert.equal(app.applicationCategory, "BusinessApplication");
  assert.equal(app.isAccessibleForFree, true);
  assert.equal(app.offers.price, "0");
  assert.equal(app.offers.priceCurrency, "EUR");
  assert.ok(!app.aggregateRating, "no fake rating");
  const faq = graph.find((node) => node["@type"] === "FAQPage");
  assert.equal(faq.mainEntity.length, NEXUS_COPY.fr.faq.length);
  assert.equal(faq.mainEntity[0].name, NEXUS_COPY.fr.faq[0].q);
  const breadcrumb = graph.find((node) => node["@type"] === "BreadcrumbList");
  assert.equal(breadcrumb.itemListElement.length, 3);
  assert.doesNotThrow(() => JSON.parse(serializeJsonLd(jsonLd)));
});

test("NEXUS is allowed in robots, in the sitemap and in the tools hub", () => {
  const entries = sitemap();
  const nexus = entries.find((entry) => entry.url.endsWith("/nexus-business-ai"));
  assert.ok(nexus, "sitemap entry");
  assert.equal(nexus.priority, 0.8);
  assert.ok(robots().rules[0].allow.includes("/nexus-business-ai"));

  const tools = listTools("fr");
  const nexusTool = tools.find((tool) => tool.slug === "nexus-business-ai");
  assert.ok(nexusTool, "hub entry");
  assert.equal(nexusTool.path, "/nexus-business-ai");
  assert.equal(nexusTool.category, "vente");
  assert.equal(nexusTool.api, "nexus-business-ai");
  assert.equal(nexusTool.docs, "NEXUS-BUSINESS");
  assert.equal(nexusTool.title, NEXUS_COPY.fr.title);
  assert.equal(tools.length, TOOL_DEFINITIONS.length);
});

test("the page and client keep the local, no-upload contract", () => {
  const page = readFileSync("app/nexus-business-ai/page.js", "utf8");
  const client = readFileSync("app/nexus-business-ai/nexus-client.js", "utf8");
  assert.match(page, /robots:\s*\{\s*index:\s*true/);
  assert.match(page, /canonical:\s*"\/nexus-business-ai"/);
  assert.match(page, /<NexusClient locale=\{locale\}/);
  assert.match(page, /buildNexusJsonLd/);
  assert.doesNotMatch(client, /fetch\(/);
  assert.doesNotMatch(client, /XMLHttpRequest/);
  assert.match(client, /calculateNexus/);
  assert.match(client, /buildNexusCsv/);
  assert.match(client, /aria-invalid/);
  assert.match(client, /aria-live/);
  assert.doesNotMatch(client, /dangerouslySetInnerHTML/);
});

test("the offer is honest: no proven customer, no invented price", () => {
  assert.match(NEXUS_COPY.fr.offer, /aucun client/);
  assert.match(NEXUS_COPY.fr.offer, /aucun prix prouvé/);
  assert.doesNotMatch(NEXUS_COPY.fr.offer, /\d+\s*€/);
  assert.match(NEXUS_COPY.en.offer, /no proven customer/);
  assert.doesNotMatch(NEXUS_COPY.en.offer, /€\s*\d|\$\s*\d/);
  const page = readFileSync("app/nexus-business-ai/page.js", "utf8");
  assert.match(page, /copy\.offerTitle/);
  assert.match(page, /copy\.offer\}/);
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
