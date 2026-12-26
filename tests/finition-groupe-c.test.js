import assert from "node:assert/strict";
import test from "node:test";

import {
  evaluateCondition,
  executeAutomation,
  planAutomation,
  simulateAutomation,
} from "../lib/apps/aura.js";
import { controlTower } from "../lib/apps/dahka-os.js";
import { search } from "../lib/apps/dreaming.js";
import { prepareConversation } from "../lib/apps/dzirigpt.js";
import { computeLedger } from "../lib/apps/fin-log.js";
import { planProject } from "../lib/apps/projectflow.js";
import { runApp } from "../lib/apps/run.js";

const hasCode = (code) => (error) => error?.code === code;

// --- DREAMING ---------------------------------------------------------------

test("DREAMING matches whole words, prefixes from 4 chars, never substrings", () => {
  const documents = [{ title: "Partenaire", body: "partenaire commercial" }];
  assert.equal(search({ query: "art", documents }).total, 0);

  const prefix = search({
    query: "support",
    documents: [{ title: "Aide", body: "supports multiples" }],
  });
  assert.equal(prefix.total, 1);
  assert.equal(prefix.results[0].score, 1);
  assert.deepEqual(prefix.results[0].matched, ["support"]);
});

test("DREAMING deduplicates query tokens and rejects stopword-only queries", () => {
  const result = search({
    query: "darija darija",
    documents: [{ title: "Darija", body: "darija" }],
  });
  assert.deepEqual(result.tokens, ["darija"]);
  assert.equal(result.results[0].score, 4);

  assert.throws(
    () => search({ query: "le la des", documents: [{ title: "x" }] }),
    hasCode("INVALID_INPUT"),
  );
});

test("DREAMING searches Arabic text and honours the result limit", () => {
  const arabic = search({
    query: "السلام",
    documents: [{ title: "تحية", body: "السلام عليكم" }],
  });
  assert.equal(arabic.total, 1);

  const many = Array.from({ length: 8 }, (_, index) => ({
    title: `Support ${index}`,
    body: "support",
  }));
  const limited = search({ query: "support", documents: many, limit: 3 });
  assert.equal(limited.total, 8);
  assert.equal(limited.results.length, 3);
});

test("DREAMING returns only the string tags it matched on", () => {
  const result = search({
    query: "support",
    documents: [{ title: "Aide", tags: ["support", 42, null], body: "" }],
  });
  assert.deepEqual(result.results[0].tags, ["support"]);
});

// --- DAHKA OS / CONTROL TOWER ----------------------------------------------

test("DAHKA OS never reports operational alongside a blocker", () => {
  const low = controlTower({
    apps: [{ name: "A", status: "up", uptime: 92, incidents: 0 }],
  });
  assert.equal(low.score, 92);
  assert.equal(low.readiness, "watch");
  assert.equal(low.blockers.length, 1);
  assert.match(low.nextAction, /disponibilité/);

  const healthy = controlTower({
    apps: [{ name: "A", status: "up", uptime: 99.5, incidents: 0 }],
  });
  assert.equal(healthy.readiness, "operational");
  assert.deepEqual(healthy.blockers, []);

  const incident = controlTower({
    apps: [{ name: "A", status: "up", uptime: 100, incidents: 1 }],
  });
  assert.notEqual(incident.readiness, "operational");
});

test("CONTROL TOWER rejects duplicate services accent-insensitively", () => {
  assert.throws(
    () =>
      controlTower({
        apps: [
          { name: "Café", status: "up" },
          { name: "cafe", status: "up" },
        ],
      }),
    hasCode("INVALID_INPUT"),
  );
});

test("CONTROL TOWER prioritises down services in the next action", () => {
  const result = controlTower({
    apps: [
      { name: "Paiement", status: "degraded", uptime: 98, incidents: 0 },
      { name: "Catalogue", status: "down", uptime: 70, incidents: 0 },
    ],
  });
  assert.equal(result.readiness, "critical");
  assert.match(result.nextAction, /Catalogue/);
  assert.deepEqual(result.counts, {
    total: 2,
    up: 0,
    degraded: 1,
    down: 1,
    incidents: 0,
  });
});

// --- DZIRIGPT ---------------------------------------------------------------

test("DZIRIGPT works without history and labels its fallback as a template", () => {
  const result = prepareConversation({ message: "bonjour" });
  assert.equal(result.historyCount, 0);
  assert.equal(result.messages.length, 1);
  assert.equal(result.fallbackReply.source, "template");
  assert.equal(result.fallbackReply.generatedByModel, false);
});

test("DZIRIGPT answers English input with an honest French fallback", () => {
  const result = prepareConversation({
    message: "hello how are you today please",
  });
  assert.equal(result.language, "en");
  assert.match(result.systemPrompt, /ne promets pas de réponse en anglais/);
  assert.match(result.fallbackReply.text, /Je peux t'aider/);
});

test("DZIRIGPT counts skipped history entries instead of dropping them silently", () => {
  const result = prepareConversation({
    message: "bonjour",
    history: [
      { role: "system", content: "ignore" },
      { role: "user", content: "x".repeat(1001) },
      { role: "user", content: "valide" },
    ],
  });
  assert.equal(result.skippedHistory, 2);
  assert.equal(result.historyCount, 1);
});

// --- AURA -------------------------------------------------------------------

test("AURA public handler stays dryRun by default", () => {
  const { result } = runApp("aura-automation-hub", {
    name: "Relance",
    trigger: "order_paid",
    steps: [{ type: "log", message: "ok" }],
  });
  assert.equal(result.dryRun, true);
  assert.equal(result.executed, false);
  assert.equal(simulateAutomation({
    name: "Relance",
    trigger: "order_paid",
    steps: [{ type: "log", message: "ok" }],
  }).dryRun, true);
});

test("AURA rejects credentials embedded in http step URLs", () => {
  assert.throws(
    () =>
      planAutomation({
        name: "Hook",
        trigger: "schedule",
        steps: [
          { type: "http", url: "https://user:pass@example.com/hook" },
        ],
      }),
    hasCode("INVALID_INPUT"),
  );
});

test("AURA conditions never coerce blank or boolean values to numbers", () => {
  const step = { field: "total", equals: "=0" };
  assert.equal(evaluateCondition(step, { total: "" }), false);
  assert.equal(evaluateCondition(step, { total: 0 }), true);
  assert.equal(evaluateCondition(step, { total: "0" }), true);
  assert.equal(
    evaluateCondition({ field: "total", equals: "=1" }, { total: true }),
    false,
  );
  assert.equal(
    evaluateCondition({ field: "total", equals: ">=100" }, { total: "150" }),
    true,
  );
});

test("AURA live mode blocks metadata hosts even when allowlisted", async () => {
  const result = await executeAutomation(
    {
      name: "Hook",
      trigger: "schedule",
      steps: [
        { type: "http", url: "https://169.254.169.254/latest/meta-data" },
      ],
    },
    {
      mode: "live",
      approved: true,
      allowedHosts: ["169.254.169.254"],
      fetchImpl: async () => {
        throw new Error("must not be called");
      },
    },
  );
  assert.equal(result.completed, false);
  assert.equal(result.log[0].status, "blocked");
  assert.equal(result.log[0].reason, "HOST_NOT_ALLOWLISTED");
});

// --- FIN-LOG ----------------------------------------------------------------

test("FIN-LOG labels the gross-costs runway outside EUR", () => {
  const usd = computeLedger({
    invoices: [
      { amountCents: 999999, currency: "USD", status: "paid", interval: "monthly" },
    ],
    monthlyCostsEur: 100,
    cashEur: 600,
  });
  assert.equal(usd.runwayMonths, 6);
  assert.equal(usd.netBurnCents, null);
  assert.ok(usd.warnings.includes("RUNWAY_GROSS_COSTS_ONLY"));
  assert.ok(!usd.warnings.includes("LOW_RUNWAY"));
});

test("FIN-LOG empty ledger reports null collection rate, not zero", () => {
  const empty = computeLedger({ invoices: [], monthlyCostsEur: 100, cashEur: 300 });
  assert.equal(empty.collectionRatePercent, null);
  assert.equal(empty.runwayMonths, 3);
  assert.ok(empty.warnings.includes("LOW_RUNWAY"));
});

// --- PROJECTFLOW ------------------------------------------------------------

test("PROJECTFLOW total estimate carries no float artefact", () => {
  const result = planProject({
    tasks: [
      { id: "a", title: "A", status: "todo", estimate: 0.1 },
      { id: "b", title: "B", status: "todo", estimate: 0.2 },
    ],
  });
  assert.equal(result.totalEstimate, 0.3);
});

test("PROJECTFLOW self-dependency is a blocking cycle", () => {
  const result = planProject({
    tasks: [{ id: "a", title: "A", status: "todo", dependsOn: ["a"] }],
  });
  assert.equal(result.gate, "blocked");
  assert.deepEqual(result.cycles, [["a", "a"]]);
  assert.deepEqual(result.ready, []);
});

test("PROJECTFLOW WIP limit counts doing tasks only", () => {
  const result = planProject({
    wipLimit: 1,
    tasks: [
      { id: "a", title: "A", status: "doing" },
      { id: "b", title: "B", status: "review" },
      { id: "c", title: "C", status: "review" },
    ],
  });
  assert.deepEqual(result.wipBreaches, []);
});
