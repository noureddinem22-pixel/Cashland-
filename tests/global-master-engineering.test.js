import test from "node:test";
import assert from "node:assert/strict";
import {
  GME_BRANCHES,
  GME_COPY,
  GME_PHASES,
  GME_SYSTEMS,
  assessExpansion,
  getGmeCopy,
  summarizeGlobalMaster,
} from "../lib/global-master-engineering.js";

test("global master: 40 systems mapped honestly, no duplicates", () => {
  assert.equal(GME_SYSTEMS.length, 40);
  assert.equal(new Set(GME_SYSTEMS.map((s) => s.id)).size, 40);
  const summary = summarizeGlobalMaster();
  assert.deepEqual(summary.byStatus, { proven: 8, prepared: 26, blocked: 2, absent: 4 });
  assert.equal(summary.readinessPct, 53);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
});

test("global master: absent systems are never presented as existing", () => {
  const absent = GME_SYSTEMS.filter((s) => s.status === "absent").map((s) => s.id);
  assert.deepEqual(absent, ["webCrawlIndex", "knowledgeGraph", "vectorSearch", "distributedCompute"]);
  const blocked = GME_SYSTEMS.filter((s) => s.status === "blocked").map((s) => s.id);
  assert.deepEqual(blocked, ["ecommerce", "intlBilling"]);
});

test("global master: 12 branches and 9 phases with honest states", () => {
  assert.equal(GME_BRANCHES.length, 12);
  assert.equal(GME_PHASES.length, 9);
  const summary = summarizeGlobalMaster();
  assert.deepEqual(summary.phasesByStatus, { proven: 3, prepared: 5, blocked: 1, absent: 0 });
  for (const system of GME_SYSTEMS) {
    assert.ok(GME_BRANCHES.includes(system.branch), system.id);
    assert.ok(system.path.startsWith("/"), system.id);
  }
});

test("global master: expansion assessment orders gates, deploys and charges nothing", () => {
  const example = assessExpansion({ replies: 3, sales: 0, subscribers: 0, billingReady: false, adsenseApproved: false });
  assert.equal(example.stage, "sell");
  assert.equal(example.declared, true);
  assert.equal(example.verified, false);
  assert.equal(example.deploysAnything, false);
  assert.equal(example.chargesMoney, false);
  assert.ok(example.flags.includes("BILLING_NOT_SETTLED"));
  assert.equal(example.gates.find((g) => g.id === "firstReply").passed, true);
  assert.equal(example.gates.find((g) => g.id === "firstSale").passed, false);

  const empty = assessExpansion({});
  assert.equal(empty.stage, "prove");
  const recurring = assessExpansion({ replies: 5, sales: 2, subscribers: 1, billingReady: true, adsenseApproved: true });
  assert.equal(recurring.stage, "expand");
  assert.ok(recurring.flags.includes("RECURRING_REVENUE_DECLARED"));
});

test("global master: copy parity across 5 languages, 40 names each", () => {
  const locales = ["fr", "en", "ar", "es", "pt"];
  const reference = Object.keys(GME_COPY.fr).sort();
  for (const locale of locales) {
    assert.deepEqual(Object.keys(GME_COPY[locale]).sort(), reference, locale);
    assert.equal(Object.keys(GME_COPY[locale].systemNames).length, 40, locale);
    assert.equal(Object.keys(GME_COPY[locale].branchNames).length, 12, locale);
    assert.equal(Object.keys(GME_COPY[locale].phaseNames).length, 9, locale);
    assert.ok(GME_COPY[locale].lead.includes("0,00") || GME_COPY[locale].lead.includes("€0.00"), locale);
  }
  assert.equal(getGmeCopy("dz"), GME_COPY.ar);
  assert.equal(getGmeCopy("xx"), GME_COPY.fr);
});
