import assert from "node:assert/strict";
import test from "node:test";
import {
  MISSION_BRANCHES,
  MISSION_GROUPS,
  MISSION_ITEMS,
  MISSION_PHASES,
  MISSION_PRIORITIES,
  getMissionCopy,
  nextMissionAction,
  summarizeMission,
} from "../lib/master-engineering-mission.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("47 names in 6 groups classified on evidence", () => {
  const summary = summarizeMission();
  assert.equal(summary.total, 47);
  assert.equal(summary.groups, 6);
  assert.deepEqual(
    MISSION_GROUPS.map((g) => g.items.length),
    [10, 9, 7, 6, 10, 5],
  );
  assert.deepEqual(summary.byStatus, {
    confirmed: 4,
    prepared: 21,
    to_verify: 21,
    blocked: 1,
  });
  assert.equal(summary.readinessPct, 30.9);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.registryApps, 15);
  assert.equal(summary.checklistProven, 110);
  assert.equal(summary.commerceGuardianInInventory, false);
});

test("ids unique, blocked is CLIC DINO, to_verify never linked", () => {
  assert.equal(new Set(MISSION_ITEMS.map((i) => i.id)).size, 47);
  assert.deepEqual(
    MISSION_ITEMS.filter((i) => i.status === "blocked").map((i) => i.id),
    ["clic-dino"],
  );
  for (const entry of MISSION_ITEMS) {
    if (entry.status === "to_verify" || entry.status === "blocked") {
      assert.equal(entry.href, null, entry.id);
    }
  }
});

test("priorities P0-P3, 7 phases, 6 branches as provided", () => {
  assert.deepEqual(
    MISSION_PRIORITIES.map((p) => p.entries.length),
    [4, 5, 5, 5],
  );
  assert.equal(MISSION_PHASES.length, 7);
  assert.equal(MISSION_BRANCHES.length, 6);
  assert.equal(nextMissionAction().priority, "p0");
  assert.equal(nextMissionAction({ "control-tower": true }).entry, "repair-ai");
});

test("copy exists in five languages", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getMissionCopy(locale);
    assert.ok(copy.title.includes("MASTER") || copy.title.length > 0);
    assert.ok(copy.lead.includes("47"));
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
    assert.equal(Object.keys(copy.statuses).length, 4);
    assert.equal(Object.keys(copy.groups).length, 6);
  }
  assert.equal(getMissionCopy("dz").title, getMissionCopy("ar").title);
  assert.equal(getMissionCopy("xx").title, getMissionCopy("fr").title);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "master_mission_view",
    "master_mission_quote_click",
    "master_mission_test_click",
    "master_mission_tower_click",
    "master_mission_universe_click",
    "master_mission_item_click",
    "master_mission_disclosure_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 238);
});
