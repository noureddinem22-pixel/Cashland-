import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { REPAIR_COPY, getRepairCopy } from "../lib/repair/copy.js";
import {
  buildRepairJsonLd,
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

test("FR, EN, AR, DZ, ES and PT copy share the same structure", () => {
  const reference = JSON.stringify(shape(REPAIR_COPY.fr));
  for (const locale of ["en", "ar", "dz", "es", "pt"]) {
    assert.equal(JSON.stringify(shape(REPAIR_COPY[locale])), reference, locale);
  }
  assert.equal(getRepairCopy("xx"), REPAIR_COPY.fr);
  assert.equal(REPAIR_COPY.dz, REPAIR_COPY.ar);
  for (const copy of Object.values(REPAIR_COPY)) {
    assert.equal(copy.faq.length, 5);
    assert.ok(copy.metaTitle.includes("NEXUS REPAIR AI"));
    assert.ok(copy.metaDescription.length > 80);
    assert.ok(copy.disclaimer.length > 60);
    assert.ok(copy.privacy.length > 60);
    assert.ok(copy.rules.length > 60);
    assert.ok(copy.offer.length > 60);
    for (const item of copy.faq) {
      assert.ok(item.q.trim().length > 10);
      assert.ok(item.a.trim().length > 40);
    }
  }
  assert.match(REPAIR_COPY.ar.faq[0].a, /[\u0600-\u06FF]/);
});

test("the offer is honest: triage, no proven customer, no invented price", () => {
  assert.match(REPAIR_COPY.fr.lead, /pas une réparation automatique/);
  assert.match(REPAIR_COPY.fr.offer, /aucun client/);
  assert.match(REPAIR_COPY.fr.offer, /aucun prix prouvé/);
  assert.doesNotMatch(REPAIR_COPY.fr.offer, /\d+\s*€/);
  assert.doesNotMatch(REPAIR_COPY.en.offer, /€\s*\d|\$\s*\d/);
  assert.match(REPAIR_COPY.en.offer, /no proven customer/);
  assert.match(REPAIR_COPY.en.lead, /not an automatic repair/);
});

test("REPAIR JSON-LD declares a free app and the visible FAQ, no fake rating", () => {
  const jsonLd = buildRepairJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "fr",
  });
  const graph = jsonLd["@graph"];
  const page = graph.find((node) => node["@type"] === "WebPage");
  assert.equal(page.url, "https://boalem.example.com/nexus-repair-ai");
  const app = graph.find((node) => node["@type"] === "SoftwareApplication");
  assert.equal(app.name, "NEXUS REPAIR AI");
  assert.equal(app.isAccessibleForFree, true);
  assert.equal(app.offers.price, "0");
  assert.equal(app.offers.priceCurrency, "EUR");
  assert.ok(!app.aggregateRating, "no fake rating");
  const faq = graph.find((node) => node["@type"] === "FAQPage");
  assert.equal(faq.mainEntity.length, REPAIR_COPY.fr.faq.length);
  assert.equal(faq.mainEntity[0].name, REPAIR_COPY.fr.faq[0].q);
  const breadcrumb = graph.find((node) => node["@type"] === "BreadcrumbList");
  assert.equal(breadcrumb.itemListElement.length, 3);
  assert.doesNotThrow(() => JSON.parse(serializeJsonLd(jsonLd)));
});

test("REPAIR is allowed in robots, in the sitemap and in the tools hub", () => {
  const entries = sitemap();
  const repair = entries.find((entry) =>
    entry.url.endsWith("/nexus-repair-ai"),
  );
  assert.ok(repair, "sitemap entry");
  assert.equal(repair.priority, 0.8);
  assert.ok(robots().rules[0].allow.includes("/nexus-repair-ai"));
  for (const path of ["/es/nexus-repair-ai", "/pt/nexus-repair-ai"]) {
    assert.ok(entries.some((entry) => entry.url.endsWith(path)), path);
    assert.ok(robots().rules[0].allow.includes(path), path);
  }

  const tools = listTools("fr");
  const repairTool = tools.find((tool) => tool.slug === "nexus-repair-ai");
  assert.ok(repairTool, "hub entry");
  assert.equal(repairTool.path, "/nexus-repair-ai");
  assert.equal(repairTool.category, "support");
  assert.equal(repairTool.api, "nexus-repair-ai");
  assert.equal(repairTool.docs, "NEXUS-REPAIR");
  assert.equal(repairTool.title, REPAIR_COPY.fr.title);
  assert.equal(tools.length, TOOL_DEFINITIONS.length);
});

test("the page and client keep the local, no-upload triage contract", () => {
  const page = readFileSync("app/nexus-repair-ai/page.js", "utf8");
  const client = readFileSync("app/nexus-repair-ai/repair-client.js", "utf8");
  assert.match(page, /robots:\s*\{\s*index:\s*true/);
  assert.match(page, /fr: "\/nexus-repair-ai"/);
  assert.match(page, /es: "\/es\/nexus-repair-ai"/);
  assert.match(page, /pt: "\/pt\/nexus-repair-ai"/);
  assert.match(page, /copy\.b2b/);
  assert.match(page, /<RepairClient locale=\{locale\}/);
  assert.match(page, /buildRepairJsonLd/);
  assert.match(page, /copy\.offer/);
  assert.doesNotMatch(client, /fetch\(/);
  assert.doesNotMatch(client, /XMLHttpRequest/);
  assert.match(client, /diagnose/);
  assert.match(client, /from "\.\.\/\.\.\/lib\/repair\/engine\.js"/);
  assert.match(client, /aria-invalid/);
  assert.match(client, /aria-live/);
  assert.match(client, /rp-safety/);
  assert.match(client, /rp-summary/);
  assert.match(client, /technicianSummary/);
  assert.match(client, /locale,/);
  assert.doesNotMatch(client, /dangerouslySetInnerHTML/);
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
