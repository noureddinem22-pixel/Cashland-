import test from "node:test";
import assert from "node:assert/strict";
import {
  ORG_AGENTS,
  ORG_COMMERCIAL,
  ORG_COPY,
  ORG_DIRECTIONS,
  ORG_FINANCIAL,
  ORG_INDICATORS,
  ORG_METHOD,
  ORG_PLATFORMS,
  ORG_PLATFORM_NAMES,
  getOrgCopy,
  readinessScore,
  summarizeOrganization,
} from "../lib/organisation-totale.js";
import { FUNNEL_EVENTS } from "../lib/funnel.js";

test("20 directions mapped honestly, no salaried team claimed", () => {
  assert.equal(ORG_DIRECTIONS.length, 20);
  const summary = summarizeOrganization();
  assert.deepEqual(summary.directions.byStatus, {
    proven: 5, prepared: 12, blocked: 2, absent: 1,
  });
  assert.equal(summary.directions.readinessPct, 55);
  assert.equal(
    ORG_DIRECTIONS.find((entry) => entry.id === "hr").status,
    "absent",
  );
  assert.equal(
    ORG_DIRECTIONS.find((entry) => entry.id === "legal").status,
    "blocked",
  );
});

test("15 platforms mapped without duplicates", () => {
  assert.equal(ORG_PLATFORMS.length, 15);
  assert.equal(new Set(ORG_PLATFORMS.map((entry) => entry.id)).size, 15);
  assert.deepEqual(summarizeOrganization().platforms.byStatus, {
    proven: 4, prepared: 9, blocked: 2, absent: 0,
  });
  assert.equal(Object.keys(ORG_PLATFORM_NAMES).length, 15);
  assert.equal(
    ORG_PLATFORMS.find((entry) => entry.id === "clicDino").status,
    "blocked",
  );
});

test("commercial, financial and agent systems counted on evidence", () => {
  assert.equal(ORG_COMMERCIAL.length, 15);
  assert.equal(ORG_FINANCIAL.length, 10);
  assert.equal(ORG_AGENTS.length, 7);
  const summary = summarizeOrganization();
  assert.deepEqual(summary.commercial.byStatus, {
    proven: 3, prepared: 9, blocked: 1, absent: 2,
  });
  assert.deepEqual(summary.financial.byStatus, {
    proven: 2, prepared: 7, blocked: 1, absent: 0,
  });
  assert.equal(summary.autonomousAgentsProven, 0);
  assert.equal(
    ORG_FINANCIAL.find((entry) => entry.id === "billing").status,
    "blocked",
  );
});

test("method has 15 ordered steps and indicators stay honest", () => {
  assert.equal(ORG_METHOD.length, 15);
  assert.equal(ORG_METHOD[0], "inventory");
  assert.equal(ORG_METHOD[13], "deployAuthorized");
  assert.equal(ORG_INDICATORS.length, 13);
  const byId = Object.fromEntries(ORG_INDICATORS.map((entry) => [entry.id, entry]));
  assert.equal(byId.payingCustomers.value, 0);
  assert.equal(byId.collectedRevenueCents.value, 0);
  assert.equal(byId.availability.value, null);
  assert.equal(byId.grossMargin.value, null);
  assert.equal(byId.retention.value, null);
});

test("summary totals and readiness are deterministic", () => {
  const summary = summarizeOrganization();
  assert.equal(summary.mappedTotal, 67);
  assert.deepEqual(summary.mappedByStatus, {
    proven: 15, prepared: 43, blocked: 6, absent: 3,
  });
  assert.equal(summary.readinessPct, 54.5);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
  assert.equal(summary.gates.length, 5);
  assert.ok(summary.gates.every((gate) => gate.passed === false));
  assert.equal(readinessScore([]), null);
});

test("copy parity across five languages", () => {
  const locales = ["fr", "en", "ar", "es", "pt"];
  const reference = Object.keys(ORG_COPY.fr).sort();
  for (const locale of locales) {
    assert.deepEqual(Object.keys(ORG_COPY[locale]).sort(), reference, locale);
    assert.equal(Object.keys(ORG_COPY[locale].directionNames).length, 20, locale);
    assert.ok(/0[.,]00/.test(ORG_COPY[locale].lead), locale);
  }
  assert.equal(getOrgCopy("dz"), ORG_COPY.ar);
  assert.equal(getOrgCopy("xx"), ORG_COPY.fr);
});

test("organization funnel events are allowlisted", () => {
  for (const event of [
    "org_view", "org_quote_click", "org_test_click", "org_tower_click",
    "org_aura_click", "org_direction_click", "org_platform_click",
  ]) {
    assert.equal(FUNNEL_EVENTS.has(event), true, event);
  }
});
