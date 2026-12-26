import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CASH_APP_IDS,
  buildProofFlowExample,
  getCashApps,
  getProofFlowCopy,
} from "../lib/cash-apps.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";

function read(path) {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

test("cash apps: 4 applications, prix prouvés ou sur devis, FR/EN/AR", () => {
  assert.deepEqual([...CASH_APP_IDS], [
    "commerce-guardian",
    "nexus-business-ai",
    "nexus-repair-ai",
    "proofflow",
  ]);
  for (const locale of ["fr", "en", "ar", "dz"]) {
    const { apps, quoteCta } = getCashApps(locale);
    assert.equal(apps.length, 4);
    assert.ok(quoteCta.length > 0);
    const byId = Object.fromEntries(apps.map((app) => [app.id, app]));
    assert.match(byId["commerce-guardian"].price, /149/);
    assert.match(byId.proofflow.price, /49/);
    assert.doesNotMatch(byId["nexus-business-ai"].price, /\d+\s*€/);
    assert.doesNotMatch(byId["nexus-repair-ai"].price, /\d+\s*€/);
  }
});

test("proofflow example is computed by the real engine and honest", () => {
  const example = buildProofFlowExample();
  assert.equal(example.incomplete.completenessPercent, 75);
  assert.equal(example.incomplete.gate, "blocked");
  assert.deepEqual(example.incomplete.missing, ["delivery_note"]);
  assert.equal(example.complete.completenessPercent, 100);
  assert.equal(example.complete.gate, "pass");
  assert.match(getProofFlowCopy("fr").offer, /49 €/);
  assert.match(getProofFlowCopy("fr").offer, /0 vente prouvée/);
  assert.match(getProofFlowCopy("en").offer, /0 proven sale/);
});

test("cash pages carry funnel counters, quote CTA and cross links", () => {
  for (const event of [
    "business_view",
    "business_quote_click",
    "repair_view",
    "repair_quote_click",
    "proofflow_view",
    "proofflow_quote_click",
    "cash_app_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const business = read("app/nexus-business-ai/page.js");
  assert.match(business, /business_view/);
  assert.match(business, /business_quote_click/);
  assert.match(business, /CashAppsLinks/);
  const repair = read("app/nexus-repair-ai/page.js");
  assert.match(repair, /repair_view/);
  assert.match(repair, /repair_quote_click/);
  assert.match(repair, /CashAppsLinks/);
  const proofflow = read("app/proofflow/page.js");
  assert.match(proofflow, /proofflow_view/);
  assert.match(proofflow, /proofflow_quote_click/);
  assert.match(proofflow, /\/services#devis/);
  assert.match(proofflow, /CashAppsLinks/);
  const guardian = read("app/commerce-guardian/page.js");
  assert.match(guardian, /CashAppsLinks/);
  assert.match(read("app/sitemap.js"), /"\/proofflow"/);
  assert.match(read("app/robots.js"), /"\/proofflow"/);
});

test("funnel summary exposes quote rates, null without denominator", () => {
  const summary = summarizeFunnel([
    { day: "2026-12-28", event: "business_view", total: 10 },
    { day: "2026-12-28", event: "business_quote_click", total: 2 },
  ]);
  assert.equal(summary.rates.business_quote_per_view, 20);
  assert.equal(summary.rates.proofflow_quote_per_view, null);
});
