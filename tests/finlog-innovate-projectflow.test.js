import assert from "node:assert/strict";
import test from "node:test";

import { computeLedger } from "../lib/apps/fin-log.js";
import { rankIdeas, scoreIdea } from "../lib/apps/innovatepro.js";
import { planProject } from "../lib/apps/projectflow.js";

test("FIN-LOG runway follows net burn, profitable ledger has no limit", () => {
  const profitable = computeLedger({
    invoices: [{ amountCents: 100000, status: "paid", interval: "monthly" }],
    monthlyCostsEur: 100,
    cashEur: 300,
  });
  assert.equal(profitable.netBurnCents, -90000);
  assert.equal(profitable.runwayMonths, null);
  assert.ok(!profitable.warnings.includes("LOW_RUNWAY"));

  const burning = computeLedger({
    invoices: [{ amountCents: 5000, status: "paid", interval: "monthly" }],
    monthlyCostsEur: 200,
    cashEur: 450,
  });
  assert.equal(burning.netBurnCents, 15000);
  assert.equal(burning.runwayMonths, 3);
  assert.ok(burning.warnings.includes("LOW_RUNWAY"));

  // Non-EUR: net burn not computable without conversion, gross runway kept.
  const usd = computeLedger({
    invoices: [
      { amountCents: 1000, currency: "USD", status: "paid", interval: "monthly" },
    ],
    monthlyCostsEur: 100,
    cashEur: 1200,
  });
  assert.equal(usd.netBurnCents, null);
  assert.equal(usd.runwayMonths, 12);
});

test("FIN-LOG reports the collection rate", () => {
  const result = computeLedger({
    invoices: [
      { amountCents: 7500, status: "paid", interval: "oneoff" },
      { amountCents: 2500, status: "failed", interval: "oneoff" },
    ],
  });
  assert.equal(result.collectionRatePercent, 75);
  assert.equal(computeLedger({ invoices: [] }).collectionRatePercent, null);
});

test("INNOVATEPRO score spans a true 0..100", () => {
  const worst = scoreIdea({
    title: "Pire",
    impact: 1,
    effort: 5,
    risk: 5,
    confidence: 1,
    strategicFit: 1,
  });
  assert.equal(worst.score, 0);
  const best = scoreIdea({
    title: "Meilleure",
    impact: 5,
    effort: 1,
    risk: 1,
    confidence: 5,
    strategicFit: 5,
  });
  assert.equal(best.score, 100);
});

test("INNOVATEPRO ranks a portfolio deterministically", () => {
  const result = rankIdeas({
    ideas: [
      { title: "Beta", impact: 2, effort: 4, risk: 3, confidence: 3, strategicFit: 3 },
      { title: "Alpha", impact: 5, effort: 1, risk: 1, confidence: 5, strategicFit: 5 },
      { title: "Gamma", impact: 2, effort: 4, risk: 3, confidence: 3, strategicFit: 3 },
    ],
  });
  assert.equal(result.ideaCount, 3);
  assert.deepEqual(
    result.ranked.map((idea) => [idea.rank, idea.title]),
    [
      [1, "Alpha"],
      [2, "Beta"],
      [3, "Gamma"],
    ],
  );
  assert.equal(result.topPick, "Alpha");
  assert.equal(result.quadrants["quick-win"], 1);
  assert.equal(result.quadrants.avoid, 2);
  assert.throws(() => rankIdeas({ ideas: [] }), /au moins 1/);
});

test("PROJECTFLOW flags a task done before its dependency", () => {
  const plan = planProject({
    tasks: [
      { id: "a", title: "A", status: "done", dependsOn: ["b"] },
      { id: "b", title: "B", status: "todo" },
    ],
  });
  assert.deepEqual(plan.inconsistencies, [
    { task: "a", dependency: "b", code: "DONE_BEFORE_DEPENDENCY" },
  ]);
  assert.equal(plan.gate, "blocked");
});

test("PROJECTFLOW rejects invalid dependencies instead of dropping them", () => {
  assert.throws(
    () =>
      planProject({
        tasks: [
          { id: "a", title: "A", status: "todo", dependsOn: ["b", 42] },
          { id: "b", title: "B", status: "todo" },
        ],
      }),
    /identifiants texte/,
  );
  const deduped = planProject({
    tasks: [
      { id: "a", title: "A", status: "todo", dependsOn: ["b", "b"] },
      { id: "b", title: "B", status: "done" },
    ],
  });
  assert.deepEqual(deduped.tasks[0].dependsOn, ["b"]);
  assert.equal(deduped.gate, "ok");
});

test("PROJECTFLOW computes the critical path of remaining work", () => {
  const plan = planProject({
    tasks: [
      { id: "a", title: "A", status: "todo", estimate: 10 },
      { id: "b", title: "B", status: "todo", estimate: 1, dependsOn: ["a"] },
      { id: "c", title: "C", status: "todo", estimate: 5 },
      { id: "d", title: "D", status: "done", estimate: 99 },
    ],
  });
  assert.deepEqual(plan.criticalPath, ["a", "b"]);
  assert.equal(plan.criticalPathEstimate, 11);

  const cyclic = planProject({
    tasks: [
      { id: "a", title: "A", status: "todo", dependsOn: ["b"] },
      { id: "b", title: "B", status: "todo", dependsOn: ["a"] },
    ],
  });
  assert.deepEqual(cyclic.criticalPath, []);
  assert.equal(cyclic.criticalPathEstimate, 0);
});
