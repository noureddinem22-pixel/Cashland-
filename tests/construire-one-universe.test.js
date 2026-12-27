import test from "node:test";
import assert from "node:assert/strict";
import {
  BUILD_COPY,
  BUILD_STEPS,
  buildReadiness,
  currentBuildStep,
  getBuildCopy,
  summarizeBuild,
} from "../lib/construire-one-universe.js";
import { FUNNEL_EVENTS } from "../lib/funnel.js";

test("9 mandatory steps in order, monetization blocked honestly", () => {
  assert.equal(BUILD_STEPS.length, 9);
  assert.deepEqual(
    BUILD_STEPS.map((entry) => entry.id),
    ["inventory", "audit", "backup", "repair", "develop", "testSecure", "monetize", "validate", "deploy"],
  );
  assert.equal(BUILD_STEPS.find((entry) => entry.id === "monetize").status, "blocked");
  assert.deepEqual(summarizeBuild().byStatus, { proven: 6, prepared: 2, blocked: 1, absent: 0 });
});

test("summary totals deterministic, no app declared finished", () => {
  const summary = summarizeBuild();
  assert.equal(summary.readinessPct, 77.8);
  assert.equal(summary.itemsTotal, 48);
  assert.equal(summary.itemsDocumented, 35);
  assert.equal(summary.applications, 15);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.ok(summary.gates.every((gate) => gate.passed === false));
  assert.equal(buildReadiness([]), null);
});

test("current step gated by billing then first sale then authorization", () => {
  assert.deepEqual(currentBuildStep(), { stepId: "monetize", gate: "billingSettled", owner: "owner" });
  assert.equal(currentBuildStep({ billingSettled: true }).gate, "firstSale");
  assert.equal(
    currentBuildStep({ billingSettled: true, firstSale: true }).stepId,
    "deploy",
  );
  assert.equal(
    currentBuildStep({ billingSettled: true, firstSale: true, deployAuthorized: true }).stepId,
    "develop",
  );
});

test("copy parity across five languages", () => {
  const reference = Object.keys(BUILD_COPY.fr).sort();
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    assert.deepEqual(Object.keys(BUILD_COPY[locale]).sort(), reference, locale);
    assert.equal(Object.keys(BUILD_COPY[locale].stepNames).length, 9, locale);
    assert.ok(/0[.,]00/.test(BUILD_COPY[locale].lead), locale);
  }
  assert.equal(getBuildCopy("dz"), BUILD_COPY.ar);
  assert.equal(getBuildCopy("xx"), BUILD_COPY.fr);
});

test("build funnel events are allowlisted", () => {
  for (const event of [
    "build_view", "build_quote_click", "build_test_click",
    "build_tower_click", "build_org_click", "build_step_click",
  ]) {
    assert.equal(FUNNEL_EVENTS.has(event), true, event);
  }
});
