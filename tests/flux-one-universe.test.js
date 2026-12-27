import assert from "node:assert/strict";
import test from "node:test";
import {
  FLOW_STEPS,
  getFlowCopy,
  nextFlowGate,
  summarizeFlow,
} from "../lib/flux-one-universe.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("11 flow steps in provided order, classified on evidence", () => {
  const summary = summarizeFlow();
  assert.equal(summary.steps, 11);
  assert.deepEqual(
    FLOW_STEPS.map((entry) => entry.id),
    [
      "nexusControl",
      "inventory",
      "audit",
      "backup",
      "corrections",
      "testsSecurity",
      "validation",
      "staging",
      "approval",
      "monetization",
      "monitoring",
    ],
  );
  assert.deepEqual(summary.byStatus, {
    proven: 6,
    prepared: 3,
    blocked: 1,
    unknown: 1,
  });
  assert.equal(summary.readinessPct, 68.2);
  assert.equal(summary.registryApps, 15);
  assert.equal(summary.inProduction, 1);
  assert.equal(summary.inProgress, 13);
  assert.equal(summary.blockedApps, 1);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.checklistProven, 110);
  assert.equal(summary.checklistAbsent, 35);
  assert.equal(summary.checklistToVerify, 65);
  assert.equal(summary.checklistTotal, 210);
  assert.equal(summary.baselineTests, 1189);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
});

test("blocked and unknown steps are never linked, next gate is staging", () => {
  const summary = summarizeFlow();
  assert.equal(summary.linkedSteps, 9);
  assert.equal(new Set(FLOW_STEPS.map((entry) => entry.id)).size, 11);
  for (const entry of FLOW_STEPS) {
    if (entry.status === "blocked" || entry.status === "unknown") {
      assert.equal(entry.href, null, entry.id);
    }
  }
  assert.equal(nextFlowGate().step, "staging");
  assert.equal(nextFlowGate({ staging: true }).step, "monetization");
  assert.equal(
    nextFlowGate({ staging: true, monetization: true }).step,
    "approval",
  );
  assert.equal(
    nextFlowGate({
      staging: true,
      monetization: true,
      approval: true,
      monitoring: true,
      backup: true,
    }).step,
    null,
  );
});

test("copy exists in five languages", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getFlowCopy(locale);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("15"));
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
    assert.equal(Object.keys(copy.statuses).length, 4);
    assert.equal(Object.keys(copy.steps).length, 11);
  }
  assert.equal(getFlowCopy("dz").title, getFlowCopy("ar").title);
  assert.equal(getFlowCopy("xx").title, getFlowCopy("fr").title);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "flux_universe_view",
    "flux_universe_quote_click",
    "flux_universe_test_click",
    "flux_universe_tower_click",
    "flux_universe_universe_click",
    "flux_universe_item_click",
    "flux_universe_disclosure_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 259);
});
