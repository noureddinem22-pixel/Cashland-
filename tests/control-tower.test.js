import test from "node:test";
import assert from "node:assert/strict";
import { summarizeControlTower } from "../lib/control-tower/engine.js";
import { controlTowerCopy } from "../lib/control-tower/snapshot.js";
import { GET } from "../app/api/control-tower/route.js";

test("control tower snapshot recalculates the proven registry totals", () => {
  const s = summarizeControlTower();
  assert.equal(s.date, "2026-12-27");
  assert.equal(s.applications, 14);
  assert.deepEqual(s.byStatus, { "EN PRODUCTION": 1, "EN COURS": 12, "BLOQUÉ": 1 });
  assert.deepEqual(s.criteria, { proven: 102, absent: 32, toVerify: 62, total: 196 });
  assert.equal(s.provenRevenueEur, 0);
});

test("control tower engine refuses an incoherent snapshot", () => {
  const bad = {
    date: "2026-12-27",
    provenRevenueEur: 0,
    apps: [{ id: "x", name: "X", status: "EN COURS", proven: 14, absent: 1, toVerify: 0, next: "verify", branch: "nexus" }],
  };
  assert.throws(() => summarizeControlTower(bad), /checklist sum/);
  const dup = { ...bad, apps: [bad.apps[0], { ...bad.apps[0], proven: 13, absent: 1 }] };
  assert.throws(() => summarizeControlTower(dup), /duplicate|checklist/);
});

test("control tower copy exists in fr, en and ar with honest limits", () => {
  for (const locale of ["fr", "en", "ar", "dz"]) {
    const copy = controlTowerCopy(locale);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("196"));
    assert.ok(copy.next.blocked.length > 0);
  }
});

test("GET /api/control-tower serves the dated snapshot without secrets", async () => {
  const res = await GET();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const body = await res.json();
  assert.equal(body.snapshot.applications, 14);
  assert.equal(body.snapshot.criteria.proven, 102);
  assert.equal(body.snapshot.provenRevenueEur, 0);
  assert.ok(!JSON.stringify(body).match(/secret|token|password/i));
});

test("readiness and commercial priority are deterministic, never finished", () => {
  const s = summarizeControlTower();
  const cg = s.apps.find((a) => a.id === "commerce-guardian");
  assert.equal(cg.readinessPercent, 57);
  assert.equal(cg.commercialPriority, 1);
  const repair = s.apps.find((a) => a.id === "nexus-repair-ai");
  assert.equal(repair.readinessPercent, 71);
  assert.equal(repair.commercialPriority, 2);
  const clic = s.apps.find((a) => a.id === "clic-dino");
  assert.equal(clic.readinessPercent, 0);
  assert.equal(clic.commercialPriority, 6);
  for (const app of s.apps) assert.ok(app.readinessPercent < 100, app.id);
});

test("total organisation groups every app in exactly one branch", () => {
  const s = summarizeControlTower();
  assert.equal(s.organization.length, 5);
  const ids = s.organization.flatMap((b) => b.appIds);
  assert.equal(ids.length, 14);
  assert.equal(new Set(ids).size, 14);
  const proven = s.organization.reduce((sum, b) => sum + b.provenCriteria, 0);
  assert.equal(proven, 102);
  const business = s.organization.find((b) => b.branch === "business");
  assert.equal(business.applications, 6);
  assert.equal(business.blocked, 1);
  for (const app of s.apps) assert.ok(app.nextOwner, app.id);
});

test("repair queue is deterministic: commercial priority, blocked last", () => {
  const s = summarizeControlTower();
  assert.equal(s.repairQueue.length, 14);
  assert.equal(s.repairQueue[s.repairQueue.length - 1], "clic-dino");
  const first = s.apps.find((a) => a.id === s.repairQueue[0]);
  assert.equal(first.commercialPriority, 1);
  const clic = s.apps.find((a) => a.id === "clic-dino");
  assert.equal(clic.nextOwner, "owner");
  const cg = s.apps.find((a) => a.id === "commerce-guardian");
  assert.equal(cg.nextOwner, "market");
});
