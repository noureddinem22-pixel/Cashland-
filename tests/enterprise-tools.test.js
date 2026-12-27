import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  ENTERPRISE_APIS,
  getEnterpriseTools,
} from "../lib/enterprise-tools.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";

function read(path) {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

test("enterprise portal: 6 needs, FR/EN/AR parity, honest statuses", () => {
  for (const locale of ["fr", "en", "ar", "dz"]) {
    const { ui, categories } = getEnterpriseTools(locale);
    assert.equal(categories.length, 6, locale);
    assert.ok(ui.title.length > 0 && ui.limits.length > 0, locale);
    const hrefs = categories.flatMap((c) => c.tools.map((t) => t.href));
    assert.equal(hrefs.length, 17, locale);
    for (const href of hrefs) assert.match(href, /^\//);
    for (const category of categories) {
      for (const tool of category.tools) {
        assert.ok(tool.status.length > 0, tool.name);
        // Seuls prix prouvés autorisés : pilote 149 € et ProofFlow 49 €.
        const prices = tool.status.match(/\d+\s*€/g) || [];
        for (const price of prices) assert.match(price, /^(149|49|00)\s*€$/);
      }
    }
  }
});

test("enterprise APIs: only real routes, same-origin, no secret", () => {
  assert.equal(ENTERPRISE_APIS.length, 9);
  for (const api of ENTERPRISE_APIS) {
    const route = `app${api.path}/route.js`;
    assert.equal(existsSync(new URL(`../${route}`, import.meta.url)), true, route);
    assert.doesNotMatch(api.purpose, /secret|token|clé/i);
  }
  const { ui } = getEnterpriseTools("fr");
  assert.match(ui.apiLead, /same-origin/);
  assert.match(ui.apiLead, /\/api\/health/);
  assert.match(ui.apiLead, /27\/12\/2026/);
  assert.equal(ENTERPRISE_APIS.filter((a) => a.auth === "public").length, 2);
  assert.equal(ENTERPRISE_APIS.filter((a) => a.auth === "same-origin").length, 7);
  assert.match(ui.apiLead, /pas aujourd'hui d'API client externe/);
  assert.match(ui.apiLead, /Bearer/);
  assert.doesNotMatch(ui.apiExample, /Bearer|token|secret/i);
});

test("enterprise page carries funnel, quote CTA, sitemap and robots", () => {
  for (const event of [
    "entreprises_view",
    "entreprises_quote_click",
    "entreprises_tool_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const page = read("app/entreprises/page.js");
  assert.match(page, /entreprises_view/);
  assert.match(page, /\/services#devis/);
  assert.match(read("app/sitemap.js"), /"\/entreprises"/);
  assert.match(read("app/robots.js"), /"\/entreprises"/);
  const summary = summarizeFunnel([
    { day: "2026-12-28", event: "entreprises_view", total: 10 },
    { day: "2026-12-28", event: "entreprises_quote_click", total: 1 },
  ]);
  assert.equal(summary.rates.entreprises_quote_per_view, 10);
  assert.equal(summary.rates.entreprises_tool_per_view, 0);
});
