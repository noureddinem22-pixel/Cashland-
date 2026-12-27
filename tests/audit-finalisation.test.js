import test from "node:test";
import assert from "node:assert/strict";
import {
  AUDIT_COPY,
  AUDIT_PHASES,
  auditReadiness,
  getAuditCopy,
  nextAuditAction,
  summarizeAudit,
} from "../lib/audit-finalisation.js";
import { FUNNEL_EVENTS } from "../lib/funnel.js";

test("10 phases, monetization blocked, only allowed statuses", () => {
  assert.equal(AUDIT_PHASES.length, 10);
  assert.deepEqual(
    AUDIT_PHASES.map((entry) => entry.id),
    [
      "inventory", "backup", "repair", "development", "ai",
      "security", "monetization", "tests", "deployment", "delivery",
    ],
  );
  assert.equal(
    AUDIT_PHASES.find((entry) => entry.id === "monetization").status,
    "blocked",
  );
  for (const entry of AUDIT_PHASES) {
    assert.ok(
      ["confirmed", "toVerify", "prepared", "blocked"].includes(entry.status),
      entry.id,
    );
    assert.ok(entry.documented <= entry.items, entry.id);
    assert.ok(entry.path.startsWith("/"), entry.id);
  }
  assert.deepEqual(summarizeAudit().byStatus, {
    confirmed: 6, toVerify: 0, prepared: 3, blocked: 1,
  });
});

test("summary: readiness 75%, items 55/77, revenue zero, none finished", () => {
  const summary = summarizeAudit();
  assert.equal(summary.readinessPct, 75);
  assert.equal(auditReadiness(), 75);
  assert.equal(summary.itemsDocumented, 55);
  assert.equal(summary.itemsTotal, 77);
  assert.equal(summary.applications, 15);
  assert.equal(summary.inProduction, 1);
  assert.equal(summary.inProgress, 13);
  assert.equal(summary.blockedApps, 1);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.checklistProven, 110);
  assert.equal(summary.checklistTotal, 210);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
  assert.ok(summary.gates.every((gate) => gate.passed === false));
});

test("readiness weights and empty list", () => {
  assert.equal(auditReadiness([]), null);
  assert.equal(
    auditReadiness([
      { status: "confirmed" }, { status: "prepared" },
      { status: "toVerify" }, { status: "blocked" },
    ]),
    43.8,
  );
});

test("next action follows declared signals, billing first", () => {
  assert.deepEqual(nextAuditAction(), {
    phaseId: "monetization", gate: "billingSettled", owner: "owner",
  });
  assert.deepEqual(nextAuditAction({ billingSettled: true }), {
    phaseId: "monetization", gate: "firstSale", owner: "market",
  });
  assert.deepEqual(
    nextAuditAction({ billingSettled: true, firstSale: true }),
    { phaseId: "tests", gate: "monitoringWeek", owner: "proof" },
  );
  assert.deepEqual(
    nextAuditAction({
      billingSettled: true, firstSale: true, monitoringWeek: true,
    }),
    { phaseId: "deployment", gate: "workflowsPermission", owner: "owner" },
  );
  assert.deepEqual(
    nextAuditAction({
      billingSettled: true, firstSale: true, monitoringWeek: true,
      workflowsPermission: true,
    }),
    { phaseId: "development", gate: null, owner: "agent" },
  );
});

test("copy parity across five languages, honest zero revenue", () => {
  const locales = ["fr", "en", "ar", "es", "pt"];
  const keys = Object.keys(AUDIT_COPY.fr).sort();
  for (const locale of locales) {
    assert.deepEqual(Object.keys(AUDIT_COPY[locale]).sort(), keys, locale);
    assert.deepEqual(
      Object.keys(AUDIT_COPY[locale].phaseNames).sort(),
      AUDIT_PHASES.map((entry) => entry.id).sort(),
      locale,
    );
    assert.ok(/0,00 €|€0\.00/.test(AUDIT_COPY[locale].lead), locale);
  }
  assert.equal(getAuditCopy("dz"), AUDIT_COPY.ar);
  assert.equal(getAuditCopy("xx"), AUDIT_COPY.fr);
  assert.equal(AUDIT_COPY.fr.statuses.confirmed, "CONFIRMÉ");
  assert.equal(AUDIT_COPY.fr.statuses.blocked, "BLOQUÉ");
});

test("funnel events registered, aggregate only", () => {
  for (const event of [
    "audit_view", "audit_quote_click", "audit_test_click",
    "audit_tower_click", "audit_dev_click", "audit_phase_click",
  ]) {
    assert.ok(FUNNEL_EVENTS.has(event), event);
  }
  assert.equal(FUNNEL_EVENTS.size, 231);
});
