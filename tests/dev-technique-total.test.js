import assert from "node:assert/strict";
import test from "node:test";
import {
  DEVTECH_CIRCLES,
  DEVTECH_COPY,
  DEVTECH_PILLARS,
  devTechReadiness,
  getDevTechCopy,
  nextDevTechAction,
  summarizeDevTech,
} from "../lib/dev-technique-total.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("operating pillars are classified on evidence", () => {
  const summary = summarizeDevTech();
  assert.equal(summary.pillars, 12);
  assert.deepEqual(summary.byStatus, {
    confirmed: 6,
    toVerify: 0,
    prepared: 5,
    blocked: 1,
  });
  assert.equal(summary.readinessPct, 70.8);
  assert.equal(devTechReadiness([]), null);
  assert.equal(new Set(DEVTECH_PILLARS.map((e) => e.id)).size, 12);
  const billing = DEVTECH_PILLARS.find((e) => e.id === "billing");
  assert.equal(billing.status, "blocked");
});

test("international circles are reused without duplication or revenue", () => {
  const summary = summarizeDevTech();
  assert.equal(summary.circles, 5);
  assert.equal(summary.activeCircles, 1);
  assert.equal(summary.preparedCircles, 4);
  assert.equal(summary.liveAssets, 23);
  assert.equal(summary.proofGates, 14);
  assert.equal(summary.nextCircle, "maghreb");
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
  assert.equal(DEVTECH_CIRCLES.length, 5);
});

test("expansion planner is deterministic and proof-gated", () => {
  assert.equal(nextDevTechAction().gate, "billingSettled");
  assert.equal(nextDevTechAction({ billingSettled: true }).gate, "firstReply");
  assert.equal(
    nextDevTechAction({ billingSettled: true, firstReply: true }).gate,
    "firstSale",
  );
  const afterSale = nextDevTechAction({
    billingSettled: true,
    firstReply: true,
    firstSale: true,
  });
  assert.equal(afterSale.gate, "nativeReview");
  assert.equal(afterSale.circle, "maghreb");
  assert.equal(
    nextDevTechAction({
      billingSettled: true,
      firstReply: true,
      firstSale: true,
      nativeReview: true,
      paymentByCountry: true,
      monitoringWeek: true,
    }).gate,
    null,
  );
});

test("copy exists in five languages with pillar name parity", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getDevTechCopy(locale);
    assert.equal(Object.keys(copy.pillarNames).length, 12);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
  }
  assert.equal(getDevTechCopy("dz"), DEVTECH_COPY.ar);
  assert.equal(getDevTechCopy("xx"), DEVTECH_COPY.fr);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "devtech_view",
    "devtech_quote_click",
    "devtech_test_click",
    "devtech_tower_click",
    "devtech_intl_click",
    "devtech_pillar_click",
    "devtech_circle_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 224);
});
