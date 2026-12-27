import assert from "node:assert/strict";
import test from "node:test";
import {
  EXCELLENCE_PRINCIPLES,
  getExcellenceCopy,
  nextExcellenceGate,
  summarizeExcellence,
} from "../lib/excellence-ingenierie.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("12 engineering principles classified on evidence", () => {
  const summary = summarizeExcellence();
  assert.equal(summary.steps, 12);
  assert.deepEqual(
    EXCELLENCE_PRINCIPLES.map((entry) => entry.id),
    [
      "product",
      "measurement",
      "quality",
      "security",
      "international",
      "deployment",
      "reliability",
      "performance",
      "accessibility",
      "costs",
      "experimentation",
      "monetization",
    ],
  );
  assert.deepEqual(summary.byStatus, {
    proven: 6,
    prepared: 4,
    blocked: 1,
    unknown: 1,
  });
  assert.equal(summary.readinessPct, 66.7);
  assert.equal(summary.registryApps, 15);
  assert.equal(summary.inProduction, 1);
  assert.equal(summary.inProgress, 13);
  assert.equal(summary.blockedApps, 1);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.checklistProven, 110);
  assert.equal(summary.checklistAbsent, 35);
  assert.equal(summary.checklistToVerify, 65);
  assert.equal(summary.checklistTotal, 210);
  assert.equal(summary.baselineTests, 1193);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
});

test("blocked and unknown principles are never linked", () => {
  const summary = summarizeExcellence();
  assert.equal(summary.linkedSteps, 10);
  assert.equal(new Set(EXCELLENCE_PRINCIPLES.map((entry) => entry.id)).size, 12);
  for (const entry of EXCELLENCE_PRINCIPLES) {
    if (entry.status === "blocked" || entry.status === "unknown") {
      assert.equal(entry.href, null, entry.id);
    }
  }
  assert.equal(nextExcellenceGate().step, "reliability");
  assert.equal(nextExcellenceGate({ reliability: true }).step, "experimentation");
  assert.equal(
    nextExcellenceGate({
      reliability: true,
      experimentation: true,
      costs: true,
      monetization: true,
      performance: true,
      accessibility: true,
    }).step,
    null,
  );
});

test("copy exists in five languages", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getExcellenceCopy(locale);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("15"));
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
    assert.equal(Object.keys(copy.statuses).length, 4);
    assert.equal(Object.keys(copy.steps).length, 12);
  }
  assert.equal(getExcellenceCopy("dz").title, getExcellenceCopy("ar").title);
  assert.equal(getExcellenceCopy("xx").title, getExcellenceCopy("fr").title);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "excellence_view",
    "excellence_quote_click",
    "excellence_test_click",
    "excellence_tower_click",
    "excellence_universe_click",
    "excellence_item_click",
    "excellence_disclosure_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 266);
});
