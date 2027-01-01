import test from "node:test";
import assert from "node:assert/strict";
import { summarizeControlTower } from "../lib/control-tower/engine.js";
import { controlTowerCopy } from "../lib/control-tower/snapshot.js";
import { GET } from "../app/api/control-tower/route.js";

test("control tower snapshot recalculates the proven registry totals", () => {
  const s = summarizeControlTower();
  assert.equal(s.date, "2026-12-27");
  assert.equal(s.applications, 15);
  assert.deepEqual(s.byStatus, { "EN PRODUCTION": 1, "EN COURS": 13, "BLOQUÉ": 1 });
  assert.deepEqual(s.criteria, { proven: 110, absent: 35, toVerify: 65, total: 210 });
  assert.equal(s.provenRevenueEur, 0);
});

test("control tower engine refuses an incoherent snapshot", () => {
  const bad = {
    date: "2026-12-27",
    provenRevenueEur: 0,
    apps: [{ id: "x", name: "X", status: "EN COURS", proven: 14, absent: 1, toVerify: 0, next: "verify", branch: "nexus", path: "/x" }],
  };
  assert.throws(() => summarizeControlTower(bad), /checklist sum/);
  const dup = { ...bad, apps: [bad.apps[0], { ...bad.apps[0], proven: 13, absent: 1 }] };
  assert.throws(() => summarizeControlTower(dup), /duplicate|checklist/);
});

test("control tower copy exists in fr, en and ar with honest limits", () => {
  for (const locale of ["fr", "en", "ar", "dz"]) {
    const copy = controlTowerCopy(locale);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("210"));
    assert.ok(copy.next.blocked.length > 0);
  }
});

test("GET /api/control-tower serves the dated snapshot without secrets", async () => {
  const res = await GET();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const body = await res.json();
  assert.equal(body.snapshot.applications, 15);
  assert.equal(body.snapshot.criteria.proven, 110);
  assert.equal(body.snapshot.provenRevenueEur, 0);
  assert.ok(!JSON.stringify(body).match(/secret|token|password/i));
});

test("GET /api/control-tower publishes the measurement state, never a guessed amount", async () => {
  const res = await GET();
  const body = await res.json();
  // Without a readable ledger the answer is "unmeasured", not zero, and no
  // amount is published even though the owner flag is checked at runtime.
  assert.ok(["measured", "empty", "unmeasured"].includes(body.revenue.state));
  assert.equal(typeof body.revenue.paidInvoiceCount, "number");
  assert.equal(body.revenue.amountsPublished, false);
  assert.deepEqual(body.revenue.currencies, []);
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
  assert.equal(ids.length, 15);
  assert.equal(new Set(ids).size, 15);
  const proven = s.organization.reduce((sum, b) => sum + b.provenCriteria, 0);
  assert.equal(proven, 110);
  const business = s.organization.find((b) => b.branch === "business");
  assert.equal(business.applications, 7);
  assert.equal(business.blocked, 1);
  for (const app of s.apps) assert.ok(app.nextOwner, app.id);
});

test("repair queue is deterministic: commercial priority, blocked last", () => {
  const s = summarizeControlTower();
  assert.equal(s.repairQueue.length, 15);
  assert.equal(s.repairQueue[s.repairQueue.length - 1], "clic-dino");
  const first = s.apps.find((a) => a.id === s.repairQueue[0]);
  assert.equal(first.commercialPriority, 1);
  const clic = s.apps.find((a) => a.id === "clic-dino");
  assert.equal(clic.nextOwner, "owner");
  const cg = s.apps.find((a) => a.id === "commerce-guardian");
  assert.equal(cg.nextOwner, "market");
});

test("functional test plan covers every app, blocked has no route", () => {
  const s = summarizeControlTower();
  assert.deepEqual(s.functionalTests, { total: 15, runnable: 14, blocked: 1 });
  const paths = s.apps.filter((a) => a.functionalTest.runnable).map((a) => a.functionalTest.path);
  assert.equal(new Set(paths).size, 14);
  for (const app of s.apps) {
    if (app.functionalTest.runnable) assert.equal(app.functionalTest.expectedHttpStatus, 200, app.id);
  }
  const clic = s.apps.find((a) => a.id === "clic-dino");
  assert.equal(clic.functionalTest.runnable, false);
  assert.equal(clic.functionalTest.path, null);
  for (const locale of ["fr", "en", "ar"]) assert.ok(controlTowerCopy(locale).functional.length > 0);
});
