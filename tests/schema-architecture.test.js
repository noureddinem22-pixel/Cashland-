import test from "node:test";
import assert from "node:assert/strict";
import {
  SCHEMA_BRANCHES,
  SCHEMA_COPY,
  SCHEMA_LEAVES,
  getSchemaCopy,
  nextSchemaAction,
  schemaReadiness,
  summarizeSchema,
} from "../lib/schema-architecture.js";
import { FUNNEL_EVENTS } from "../lib/funnel.js";

test("6 branches under the tower, 15 leaves, exact schema shape", () => {
  assert.deepEqual(
    SCHEMA_BRANCHES.map((entry) => entry.id),
    ["os", "ai", "business", "commerce", "saas", "infra"],
  );
  assert.deepEqual(
    SCHEMA_BRANCHES.map((entry) => entry.leaves.length),
    [1, 3, 2, 2, 3, 4],
  );
  assert.equal(SCHEMA_LEAVES.length, 15);
  assert.equal(new Set(SCHEMA_LEAVES.map((entry) => entry.id)).size, 15);
  for (const entry of [...SCHEMA_BRANCHES, ...SCHEMA_LEAVES]) {
    assert.ok(
      ["confirmed", "toVerify", "prepared", "blocked"].includes(entry.status),
      entry.id,
    );
  }
});

test("unproven elements stay to verify, CLIC DINO blocked", () => {
  const byId = Object.fromEntries(SCHEMA_LEAVES.map((entry) => [entry.id, entry]));
  assert.equal(byId["pilot-pro"].status, "toVerify");
  assert.equal(byId["pilot-pro"].path, null);
  assert.equal(byId.ovhcloud.status, "toVerify");
  assert.equal(byId.ovhcloud.path, null);
  assert.equal(byId["clic-dino"].status, "blocked");
  assert.equal(byId["clic-dino"].path, null);
  assert.equal(byId.cashland.status, "confirmed");
  assert.deepEqual(summarizeSchema().byStatus, {
    confirmed: 4, toVerify: 2, prepared: 8, blocked: 1,
  });
});

test("summary: readiness 56.7%, 23 nodes, revenue zero, none finished", () => {
  const summary = summarizeSchema();
  assert.equal(summary.root, "DAHKA ONE UNIVERSE");
  assert.equal(summary.tower, "NEXUS CONTROL TOWER");
  assert.equal(summary.branches, 6);
  assert.equal(summary.leaves, 15);
  assert.equal(summary.nodes, 23);
  assert.equal(summary.readinessPct, 56.7);
  assert.equal(schemaReadiness(), 56.7);
  assert.equal(summary.linkedLeaves, 9);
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
  assert.equal(schemaReadiness([]), null);
  assert.equal(schemaReadiness([{ status: "confirmed" }]), 100);
  assert.equal(schemaReadiness([{ status: "blocked" }]), 0);
  assert.equal(
    schemaReadiness([{ status: "prepared" }, { status: "toVerify" }]),
    37.5,
  );
});

test("next action is deterministic on declared signals", () => {
  assert.deepEqual(nextSchemaAction(), {
    branchId: "os", gate: "pilotProProof", owner: "proof",
  });
  assert.deepEqual(nextSchemaAction({ pilotProProof: true }), {
    branchId: "infra", gate: "ovhAccess", owner: "owner",
  });
  assert.deepEqual(
    nextSchemaAction({ pilotProProof: true, ovhAccess: true }),
    { branchId: "commerce", gate: "firstSale", owner: "market" },
  );
  assert.deepEqual(
    nextSchemaAction({ pilotProProof: true, ovhAccess: true, firstSale: true }),
    { branchId: "saas", gate: null, owner: "agent" },
  );
});

test("copy parity across 5 locales, honest zero revenue", () => {
  const locales = ["fr", "en", "ar", "es", "pt"];
  const keys = Object.keys(SCHEMA_COPY.fr).sort();
  for (const locale of locales) {
    assert.deepEqual(Object.keys(SCHEMA_COPY[locale]).sort(), keys, locale);
    assert.deepEqual(
      Object.keys(SCHEMA_COPY[locale].branchNames).sort(),
      ["ai", "business", "commerce", "infra", "os", "saas"],
      locale,
    );
    assert.match(SCHEMA_COPY[locale].lead, /0,00 €|€0\.00/, locale);
  }
  assert.equal(getSchemaCopy("dz"), SCHEMA_COPY.ar);
  assert.equal(getSchemaCopy("xx"), SCHEMA_COPY.fr);
  assert.equal(getSchemaCopy("es"), SCHEMA_COPY.es);
});

test("funnel events for the schema page are allowlisted", () => {
  for (const event of [
    "schema_view", "schema_quote_click", "schema_test_click",
    "schema_tower_click", "schema_audit_click", "schema_branch_click",
    "schema_leaf_click",
  ]) {
    assert.ok(FUNNEL_EVENTS.has(event), event);
  }
  assert.equal(FUNNEL_EVENTS.size, 210);
});
