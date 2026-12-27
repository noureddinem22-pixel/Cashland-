import assert from "node:assert/strict";
import test from "node:test";
import {
  FINITION_COPY,
  FINISHING_QUEUE,
  getFinitionCopy,
  nextFinitionAction,
  summarizeFinition,
} from "../lib/finition-genie.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("finishing queue counts exactly 100 remaining criteria", () => {
  const summary = summarizeFinition();
  assert.equal(summary.applications, 15);
  assert.equal(summary.provenCriteria, 110);
  assert.equal(summary.absentCriteria, 35);
  assert.equal(summary.toVerifyCriteria, 65);
  assert.equal(summary.remainingCriteria, 100);
  assert.equal(summary.totalCriteria, 210);
  assert.equal(summary.readinessPct, 52.4);
  assert.equal(summary.finishedApps, 0);
  assert.equal(new Set(FINISHING_QUEUE.map((e) => e.id)).size, 15);
  for (const entry of FINISHING_QUEUE) {
    assert.equal(entry.proven + entry.absent + entry.toVerify, 14);
    assert.equal(entry.remaining, entry.absent + entry.toVerify);
  }
});

test("queue runs from closest to blocked, owners split the remainder", () => {
  const summary = summarizeFinition();
  assert.equal(summary.closestAppId, "nexus-repair-ai");
  assert.equal(summary.closestRemaining, 4);
  assert.equal(FINISHING_QUEUE.at(-1).id, "clic-dino");
  assert.equal(FINISHING_QUEUE.at(-1).path, null);
  assert.deepEqual(summary.byOwner, { agent: 7, market: 5, owner: 3 });
  assert.deepEqual(summary.remainingByOwner, {
    agent: 44,
    market: 27,
    owner: 29,
  });
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
});

test("next action follows the proven gates in order", () => {
  assert.equal(nextFinitionAction().gate, "billingSettled");
  assert.equal(
    nextFinitionAction({ billingSettled: true }).gate,
    "firstProspectReply",
  );
  assert.equal(
    nextFinitionAction({ billingSettled: true, firstProspectReply: true })
      .gate,
    "firstSale",
  );
  assert.equal(
    nextFinitionAction({
      billingSettled: true,
      firstProspectReply: true,
      firstSale: true,
    }).gate,
    "monitoringWeek",
  );
  const last = nextFinitionAction({
    billingSettled: true,
    firstProspectReply: true,
    firstSale: true,
    monitoringWeek: true,
  });
  assert.equal(last.gate, null);
  assert.equal(last.appId, "nexus-repair-ai");
});

test("copy exists in five languages", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getFinitionCopy(locale);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
    assert.ok(copy.lead.includes("100"));
    assert.equal(Object.keys(copy.statuses).length, 3);
    assert.equal(Object.keys(copy.owners).length, 3);
  }
  assert.equal(getFinitionCopy("dz"), FINITION_COPY.ar);
  assert.equal(getFinitionCopy("xx"), FINITION_COPY.fr);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "finition_view",
    "finition_quote_click",
    "finition_test_click",
    "finition_tower_click",
    "finition_universe_click",
    "finition_app_click",
    "finition_disclosure_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 245);
});
