import test from "node:test";
import assert from "node:assert/strict";
import {
  DEV_COPY,
  DEV_PROJECTS,
  DEV_SECTIONS,
  devReadiness,
  getDevCopy,
  nextDevAction,
  summarizeDev,
} from "../lib/developpement-integral.js";
import { FUNNEL_EVENTS } from "../lib/funnel.js";

test("9 sections, monetization blocked, only allowed statuses", () => {
  assert.equal(DEV_SECTIONS.length, 9);
  assert.deepEqual(
    DEV_SECTIONS.map((entry) => entry.id),
    [
      "inventory", "architecture", "repair", "development", "security",
      "tests", "monetization", "delivery", "report",
    ],
  );
  assert.equal(
    DEV_SECTIONS.find((entry) => entry.id === "monetization").status,
    "blocked",
  );
  for (const entry of [...DEV_SECTIONS, ...DEV_PROJECTS]) {
    assert.ok(
      ["confirmed", "toVerify", "prepared", "blocked"].includes(entry.status),
      entry.id,
    );
  }
  assert.deepEqual(summarizeDev().byStatus, {
    confirmed: 5, toVerify: 0, prepared: 3, blocked: 1,
  });
});

test("per-project report: 15 projects, checklist 110/210, revenue zero", () => {
  const summary = summarizeDev();
  assert.equal(DEV_PROJECTS.length, 15);
  assert.deepEqual(summary.projectsByStatus, {
    confirmed: 3, toVerify: 2, prepared: 9, blocked: 1,
  });
  assert.equal(summary.checklistProven, 110);
  assert.equal(summary.checklistTotal, 210);
  assert.ok(DEV_PROJECTS.every((entry) => entry.revenueCents === 0));
  assert.equal(
    DEV_PROJECTS.find((entry) => entry.id === "clicDino").path,
    null,
  );
});

test("summary totals deterministic, no app declared finished", () => {
  const summary = summarizeDev();
  assert.equal(summary.readinessPct, 72.2);
  assert.equal(summary.itemsTotal, 60);
  assert.equal(summary.itemsDocumented, 43);
  assert.equal(summary.applications, 15);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.ok(summary.gates.every((gate) => gate.passed === false));
  assert.equal(devReadiness([]), null);
});

test("next action gated by billing then first sale then proofs", () => {
  assert.deepEqual(nextDevAction(), {
    sectionId: "monetization", gate: "billingSettled", owner: "owner",
  });
  assert.equal(nextDevAction({ billingSettled: true }).gate, "firstSale");
  assert.equal(
    nextDevAction({ billingSettled: true, firstSale: true }).sectionId,
    "tests",
  );
  assert.equal(
    nextDevAction({
      billingSettled: true, firstSale: true, monitoringWeek: true,
    }).sectionId,
    "delivery",
  );
  assert.equal(
    nextDevAction({
      billingSettled: true, firstSale: true,
      monitoringWeek: true, workflowsPermission: true,
    }).sectionId,
    "development",
  );
});

test("copy parity across five languages", () => {
  const reference = Object.keys(DEV_COPY.fr).sort();
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    assert.deepEqual(Object.keys(DEV_COPY[locale]).sort(), reference, locale);
    assert.equal(Object.keys(DEV_COPY[locale].sectionNames).length, 9, locale);
    assert.equal(Object.keys(DEV_COPY[locale].statuses).length, 4, locale);
    assert.ok(/0[.,]00/.test(DEV_COPY[locale].lead), locale);
  }
  assert.equal(getDevCopy("dz"), DEV_COPY.ar);
  assert.equal(getDevCopy("xx"), DEV_COPY.fr);
});

test("dev funnel events are allowlisted", () => {
  for (const event of [
    "dev_view", "dev_quote_click", "dev_test_click", "dev_tower_click",
    "dev_finish_click", "dev_section_click", "dev_project_click",
  ]) {
    assert.equal(FUNNEL_EVENTS.has(event), true, event);
  }
  assert.equal(FUNNEL_EVENTS.size, 231);
});
