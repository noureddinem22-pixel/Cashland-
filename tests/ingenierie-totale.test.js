import test from "node:test";
import assert from "node:assert/strict";
import {
  ENGINEERING_COPY,
  ENGINEERING_DOMAINS,
  engineeringReadiness,
  getEngineeringCopy,
  nextEngineeringAction,
  summarizeEngineering,
} from "../lib/ingenierie-totale.js";
import { FUNNEL_EVENTS } from "../lib/funnel.js";

test("10 engineering domains, unique ids, honest statuses", () => {
  assert.deepEqual(
    ENGINEERING_DOMAINS.map((entry) => entry.id),
    [
      "architecture", "code", "tests", "security", "data",
      "deployment", "observability", "accessibility", "monetization", "commercial",
    ],
  );
  assert.equal(new Set(ENGINEERING_DOMAINS.map((entry) => entry.id)).size, 10);
  for (const entry of ENGINEERING_DOMAINS) {
    assert.ok(["confirmed", "prepared", "blocked"].includes(entry.status), entry.id);
    assert.ok(entry.path.startsWith("/"), entry.id);
    assert.ok(entry.documented <= entry.total, entry.id);
  }
});

test("monetization stays blocked, commercial only prepared", () => {
  const byId = Object.fromEntries(ENGINEERING_DOMAINS.map((entry) => [entry.id, entry]));
  assert.equal(byId.monetization.status, "blocked");
  assert.equal(byId.commercial.status, "prepared");
  assert.deepEqual(summarizeEngineering().byStatus, {
    confirmed: 4, prepared: 5, blocked: 1,
  });
});

test("summary: readiness 65%, 27/40 documented, revenue zero", () => {
  const summary = summarizeEngineering();
  assert.equal(summary.domains, 10);
  assert.equal(summary.readinessPct, 65);
  assert.equal(engineeringReadiness(), 65);
  assert.equal(summary.documentedElements, 27);
  assert.equal(summary.totalElements, 40);
  assert.equal(summary.applications, 15);
  assert.equal(summary.inProduction, 1);
  assert.equal(summary.inProgress, 13);
  assert.equal(summary.blockedApps, 1);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.checklistProven, 110);
  assert.equal(summary.checklistTotal, 210);
  assert.equal(summary.baselineTests, 1125);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
  assert.ok(summary.gates.every((gate) => gate.passed === false));
});

test("readiness weights and empty list", () => {
  assert.equal(engineeringReadiness([]), null);
  assert.equal(engineeringReadiness([{ status: "confirmed" }]), 100);
  assert.equal(engineeringReadiness([{ status: "blocked" }]), 0);
  assert.equal(
    engineeringReadiness([{ status: "prepared" }, { status: "blocked" }]),
    25,
  );
});

test("next action is deterministic on declared signals", () => {
  assert.deepEqual(nextEngineeringAction(), {
    domainId: "monetization", gate: "billingSettled", owner: "owner",
  });
  assert.deepEqual(nextEngineeringAction({ billingSettled: true }), {
    domainId: "commercial", gate: "firstSale", owner: "market",
  });
  assert.deepEqual(
    nextEngineeringAction({ billingSettled: true, firstSale: true }),
    { domainId: "observability", gate: "monitoringWeek", owner: "proof" },
  );
  assert.deepEqual(
    nextEngineeringAction({
      billingSettled: true, firstSale: true, monitoringWeek: true,
    }),
    { domainId: "code", gate: null, owner: "agent" },
  );
});

test("copy parity across 5 locales, honest zero revenue", () => {
  const locales = ["fr", "en", "ar", "es", "pt"];
  const keys = Object.keys(ENGINEERING_COPY.fr).sort();
  for (const locale of locales) {
    assert.deepEqual(Object.keys(ENGINEERING_COPY[locale]).sort(), keys, locale);
    assert.equal(Object.keys(ENGINEERING_COPY[locale].domainNames).length, 10, locale);
    assert.match(ENGINEERING_COPY[locale].lead, /0,00 €|€0\.00/, locale);
  }
  assert.equal(getEngineeringCopy("dz"), ENGINEERING_COPY.ar);
  assert.equal(getEngineeringCopy("xx"), ENGINEERING_COPY.fr);
  assert.equal(getEngineeringCopy("es"), ENGINEERING_COPY.es);
});

test("funnel events for the engineering page are allowlisted", () => {
  for (const event of [
    "engineering_view", "engineering_quote_click", "engineering_test_click",
    "engineering_tower_click", "engineering_schema_click",
    "engineering_domain_click",
  ]) {
    assert.ok(FUNNEL_EVENTS.has(event), event);
  }
  assert.equal(FUNNEL_EVENTS.size, 175);
});
