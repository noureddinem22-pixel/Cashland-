import assert from "node:assert/strict";
import test from "node:test";
import {
  AI_CHANNELS,
  AI_CIRCLES,
  AI_COMMERCE_COPY,
  AI_SYSTEMS,
  aiCommerceReadiness,
  getAiCommerceCopy,
  nextAiCommerceAction,
  summarizeAiCommerce,
} from "../lib/systemes-ia-commercialisation.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("AI systems are classified on evidence without invented autonomy", () => {
  const summary = summarizeAiCommerce();
  assert.equal(summary.systems, 10);
  assert.deepEqual(summary.byStatus, {
    confirmed: 4,
    toVerify: 2,
    prepared: 4,
    blocked: 0,
  });
  assert.equal(summary.readinessPct, 65);
  assert.equal(aiCommerceReadiness([]), null);
  assert.equal(new Set(AI_SYSTEMS.map((e) => e.id)).size, 10);
  assert.equal(summary.linkedSystems, 8);
  assert.equal(summary.modelGeneration, false);
  assert.equal(summary.autonomousAgentsProven, 0);
  for (const id of ["vectorSearch", "autonomousAgents"]) {
    const entry = AI_SYSTEMS.find((e) => e.id === id);
    assert.equal(entry.status, "toVerify");
    assert.equal(entry.path, null);
  }
});

test("commercialization reuses channels and circles without duplicates", () => {
  const summary = summarizeAiCommerce();
  assert.equal(summary.channels, 7);
  assert.deepEqual(summary.channelsByReadiness, {
    ready: 2,
    prepared: 3,
    external: 2,
  });
  assert.equal(new Set(AI_CHANNELS.map((e) => e.id)).size, 7);
  assert.equal(summary.circles, 5);
  assert.equal(summary.activeCircles, 1);
  assert.equal(summary.preparedCircles, 4);
  assert.equal(summary.circleAssets, 23);
  assert.equal(summary.circleGates, 14);
  assert.equal(new Set(AI_CIRCLES.map((e) => e.id)).size, 5);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
});

test("next action sells in the active circle before expanding", () => {
  assert.equal(nextAiCommerceAction().gate, "billingSettled");
  assert.equal(
    nextAiCommerceAction({ billingSettled: true }).gate,
    "firstReply",
  );
  assert.equal(
    nextAiCommerceAction({ billingSettled: true, firstReply: true }).gate,
    "firstSale",
  );
  assert.equal(
    nextAiCommerceAction({
      billingSettled: true,
      firstReply: true,
      firstSale: true,
    }).gate,
    "nativeReview",
  );
  assert.equal(
    nextAiCommerceAction({
      billingSettled: true,
      firstReply: true,
      firstSale: true,
      nativeReview: true,
    }).gate,
    "paymentByCountry",
  );
  assert.equal(
    nextAiCommerceAction({
      billingSettled: true,
      firstReply: true,
      firstSale: true,
      nativeReview: true,
      paymentByCountry: true,
    }).gate,
    null,
  );
});

test("copy exists in five languages with name parity", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getAiCommerceCopy(locale);
    assert.equal(Object.keys(copy.systemNames).length, 10);
    assert.equal(Object.keys(copy.channelNames).length, 7);
    assert.equal(Object.keys(copy.circleNames).length, 5);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
  }
  assert.equal(getAiCommerceCopy("dz"), AI_COMMERCE_COPY.ar);
  assert.equal(getAiCommerceCopy("xx"), AI_COMMERCE_COPY.fr);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "ai_commerce_view",
    "ai_commerce_quote_click",
    "ai_commerce_test_click",
    "ai_commerce_ai_click",
    "ai_commerce_intl_click",
    "ai_commerce_system_click",
    "ai_commerce_channel_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 224);
});
