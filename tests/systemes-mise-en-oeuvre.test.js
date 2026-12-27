import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  IMPL_COPY,
  IMPL_ES_PATH,
  IMPL_PATH,
  IMPL_PT_PATH,
  IMPL_SYSTEMS,
  getImplCopy,
  planExecution,
  summarizeImplementation,
} from "../lib/systemes-mise-en-oeuvre.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";

test("implementation paths are stable in three routes", () => {
  assert.equal(IMPL_PATH, "/systemes-mise-en-oeuvre");
  assert.equal(IMPL_ES_PATH, "/es/sistemas-implementacion");
  assert.equal(IMPL_PT_PATH, "/pt/sistemas-implementacao");
});

test("eight systems mapped without duplicates, billing blocked by owner", () => {
  assert.equal(IMPL_SYSTEMS.length, 8);
  assert.equal(new Set(IMPL_SYSTEMS.map((s) => s.id)).size, 8);
  const summary = summarizeImplementation();
  assert.deepEqual(summary.byStatus, { proven: 2, prepared: 5, blocked: 1 });
  assert.equal(IMPL_SYSTEMS.find((s) => s.id === "billing").owner, "owner");
  assert.equal(summary.cadenceMinutesPerWeek, 420);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
});

test("planner stages follow declared signals deterministically", () => {
  assert.equal(planExecution({}).stage, "launch");
  assert.equal(planExecution({ contacted: 25 }).stage, "followUp");
  assert.equal(planExecution({ contacted: 25, replies: 3 }).stage, "demo");
  assert.equal(planExecution({ contacted: 25, replies: 3, demos: 2 }).stage, "quote");
  assert.equal(planExecution({ contacted: 25, replies: 3, demos: 2, quotes: 1 }).stage, "close");
  assert.equal(planExecution({ quotes: 1, sales: 1, billingReady: true }).stage, "deliver");
});

test("planner never sends, charges or verifies, and flags billing gate", () => {
  const plan = planExecution({ contacted: 25, replies: 3, demos: 2, quotes: 1 });
  assert.equal(plan.sendsMessages, false);
  assert.equal(plan.chargesMoney, false);
  assert.equal(plan.verified, false);
  assert.ok(plan.flags.includes("BILLING_NOT_SETTLED"));
  assert.ok(plan.flags.includes("QUOTE_WITHOUT_BILLING"));
  assert.equal(plan.actions[0].id, "settleBilling");
  assert.equal(plan.replyRatePct, 12);
  assert.equal(plan.demoRatePct, 66.7);
  assert.equal(plan.quoteRatePct, 50);
  assert.equal(plan.saleRatePct, 0);
  assert.deepEqual(plan.gates.map((g) => g.passed), [true, true, true, false, false]);
});

test("planner is safe on empty and invalid input", () => {
  const plan = planExecution({ contacted: -5, replies: "x" });
  assert.equal(plan.replyRatePct, null);
  assert.equal(plan.stage, "launch");
  assert.ok(planExecution({ contacted: 100 }).flags.includes("NO_REPLY_AFTER_100"));
});

test("copy exists in five languages with key parity and honest revenue", () => {
  const locales = ["fr", "en", "ar", "es", "pt"];
  const keys = Object.keys(IMPL_COPY.fr).sort();
  for (const locale of locales) {
    assert.deepEqual(Object.keys(IMPL_COPY[locale]).sort(), keys);
    assert.match(IMPL_COPY[locale].lead, /0[.,]00/);
    assert.equal(Object.keys(IMPL_COPY[locale].systemNames).length, 8);
  }
  assert.equal(getImplCopy("dz"), IMPL_COPY.ar);
  assert.equal(getImplCopy("xx"), IMPL_COPY.fr);
});

test("funnel events are allowlisted and rates computed", () => {
  for (const event of ["impl_view", "impl_quote_click", "impl_test_click", "impl_engine_click", "impl_tower_click", "impl_system_click"]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const summary = summarizeFunnel([
    { event: "impl_view", total: 10 },
    { event: "impl_quote_click", total: 2 },
    { event: "impl_system_click", total: 5 },
  ]);
  assert.equal(summary.rates.impl_quote_per_view, 20);
  assert.equal(summary.rates.impl_system_per_view, 50);
});

test("page wires funnel, hreflang paths and honest copy", async () => {
  const page = await readFile(
    new URL("../app/systemes-mise-en-oeuvre/page.js", import.meta.url), "utf8",
  );
  assert.match(page, /impl_view/);
  assert.match(page, /IMPL_ES_PATH/);
  assert.match(page, /IMPL_PT_PATH/);
  assert.match(page, /summarizeImplementation/);
});
