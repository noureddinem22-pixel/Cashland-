import assert from "node:assert/strict";
import test from "node:test";
import {
  PROSPECT_PLAN,
  REVENUE_STEPS,
  REVENUS_COPY,
  getRevenusCopy,
  nextRevenueAction,
  summarizeRevenueDevelopment,
} from "../lib/developper-revenus.js";
import { FLUX_CHANNEL_IDS } from "../lib/flux-financier.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("revenue development reuses the 7 channels and 5 circles", () => {
  const summary = summarizeRevenueDevelopment();
  assert.equal(summary.channels, 7);
  assert.deepEqual(summary.byReadiness, { ready: 2, prepared: 3, external: 2 });
  assert.equal(summary.circles, 5);
  assert.deepEqual(summary.circlesByStatus, { active: 1, prepared: 4 });
  assert.equal(summary.circleAssets, 23);
  assert.equal(summary.circleGates, 14);
  assert.equal(summary.readinessPct, 55);
  assert.deepEqual(summary.tierPricesEur, [9, 19, 29]);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
});

test("prospect plan is proven and nothing sent or answered yet", () => {
  assert.equal(PROSPECT_PLAN.eligibleProspects, 25);
  assert.equal(PROSPECT_PLAN.merchants + PROSPECT_PLAN.agencies, 25);
  assert.equal(PROSPECT_PLAN.batches * PROSPECT_PLAN.perBatch, 25);
  assert.equal(PROSPECT_PLAN.repliesProven, 0);
  assert.equal(PROSPECT_PLAN.sentProven, 0);
});

test("ten steps, each attached to an existing channel", () => {
  assert.equal(REVENUE_STEPS.length, 10);
  assert.equal(new Set(REVENUE_STEPS.map((s) => s.id)).size, 10);
  for (const step of REVENUE_STEPS) {
    assert.ok(FLUX_CHANNEL_IDS.includes(step.channel), step.id);
  }
});

test("next action follows the evidence order", () => {
  assert.equal(nextRevenueAction().step, "billing");
  assert.equal(nextRevenueAction({ billingSettled: true }).step, "prospectBatches");
  assert.equal(
    nextRevenueAction({ billingSettled: true, batchesSent: true }).step,
    "firstReply",
  );
  const all = Object.fromEntries(REVENUE_STEPS.map((s) => [s.signal, true]));
  assert.equal(nextRevenueAction(all).step, null);
});

test("copy exists in five languages", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getRevenusCopy(locale);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
    assert.ok(copy.lead.includes("25"));
    assert.equal(Object.keys(copy.steps).length, 10);
    assert.equal(Object.keys(copy.owners).length, 4);
    assert.equal(Object.keys(copy.readiness).length, 3);
  }
  assert.equal(getRevenusCopy("dz"), REVENUS_COPY.ar);
  assert.equal(getRevenusCopy("xx"), REVENUS_COPY.fr);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "revenus_dev_view",
    "revenus_dev_quote_click",
    "revenus_dev_test_click",
    "revenus_dev_flux_click",
    "revenus_dev_intl_click",
    "revenus_dev_channel_click",
    "revenus_dev_disclosure_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 245);
});
