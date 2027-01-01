import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { getCalcCopy } from "../lib/calc/copy.js";
import { getCalcSpec } from "../lib/calc/specs.js";
import { buildCalcJsonLd } from "../lib/calc/jsonld.js";
import { serializeJsonLd } from "../lib/marketing/structured-data.js";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";

const ORIGINAL_SITE_URL = process.env.SITE_URL;

afterEach(() => {
  if (ORIGINAL_SITE_URL === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = ORIGINAL_SITE_URL;
});

const TOOL_ID = "commission-affiliation";
const PATH = "/commission-affiliation";
const LOCALES = ["fr", "en", "ar", "dz"];

test("commission-affiliation: every locale documents every field and every output", () => {
  const spec = getCalcSpec(TOOL_ID);
  const shapes = LOCALES.map((locale) => {
    const copy = getCalcCopy(TOOL_ID, locale);
    assert.ok(copy, locale);
    assert.equal(copy.name, "COMMISSION AFFILIATION");
    for (const field of spec.fields) assert.ok(copy.fields[field.key], `${locale}.${field.key}`);
    for (const output of spec.outputs) {
      assert.ok(copy.outputs[output.key], `${locale}.${output.key}`);
    }
    assert.ok(copy.metaDescription.length > 40, `${locale}.metaDescription`);
    assert.equal(copy.faq.length, 3, `${locale}.faq`);
    return Object.keys(copy.fields).sort().join(",");
  });
  assert.equal(new Set(shapes).size, 1, "field keys must match across locales");
});

test("commission-affiliation: the JSON-LD stays honest and complete", () => {
  process.env.SITE_URL = "https://dahka.test";
  const graph = buildCalcJsonLd({
    toolId: TOOL_ID,
    path: PATH,
    name: "COMMISSION AFFILIATION",
    siteUrl: "https://dahka.test",
    locale: "fr",
  })["@graph"];
  const types = graph.map((node) => node["@type"]);
  assert.deepEqual(types, ["WebPage", "SoftwareApplication", "FAQPage", "BreadcrumbList"]);
  const app = graph[1];
  assert.equal(app.isAccessibleForFree, true);
  assert.equal(app.offers.price, "0");
  assert.equal(graph[2].mainEntity.length, 3);
  const serialized = serializeJsonLd({ "@context": "https://schema.org", "@graph": graph });
  assert.doesNotMatch(serialized, /aggregateRating|review/i);
  assert.match(serialized, /https:\/\/dahka\.test\/commission-affiliation/);
});

test("commission-affiliation: the page is advertised in the sitemap and allowed in robots", () => {
  process.env.SITE_URL = "https://dahka.test";
  const entries = sitemap();
  assert.ok(entries.some((entry) => entry.url.endsWith(PATH)), "sitemap");
  const allowed = robots().rules[0].allow;
  assert.ok(allowed.includes(PATH), "robots");
  assert.deepEqual(robots().rules[0].disallow, ["/api/"]);
});
