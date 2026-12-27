import test from "node:test";
import assert from "node:assert/strict";
import {
  FINISH_COPY,
  FINISH_DOMAINS,
  finishReadiness,
  getFinishCopy,
  nextFinishAction,
  summarizeFinish,
} from "../lib/finition-experte.js";
import { FUNNEL_EVENTS } from "../lib/funnel.js";

test("10 finish domains, commercial blocked honestly", () => {
  assert.equal(FINISH_DOMAINS.length, 10);
  assert.deepEqual(
    FINISH_DOMAINS.map((entry) => entry.id),
    [
      "codeQuality", "tests", "security", "accessibility", "languages",
      "seo", "performance", "reliability", "commercial", "documentation",
    ],
  );
  assert.equal(
    FINISH_DOMAINS.find((entry) => entry.id === "commercial").status,
    "blocked",
  );
  assert.deepEqual(summarizeFinish().byStatus, {
    proven: 5, prepared: 4, blocked: 1, absent: 0,
  });
});

test("summary totals deterministic, no app declared finished", () => {
  const summary = summarizeFinish();
  assert.equal(summary.readinessPct, 70);
  assert.equal(summary.itemsTotal, 58);
  assert.equal(summary.itemsDocumented, 39);
  assert.equal(summary.applications, 15);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.ok(summary.gates.every((gate) => gate.passed === false));
  assert.equal(finishReadiness([]), null);
});

test("next action gated by billing then first sale then proofs", () => {
  assert.deepEqual(nextFinishAction(), {
    domainId: "commercial", gate: "billingSettled", owner: "owner",
  });
  assert.equal(nextFinishAction({ billingSettled: true }).gate, "firstSale");
  assert.equal(
    nextFinishAction({ billingSettled: true, firstSale: true }).domainId,
    "reliability",
  );
  assert.equal(
    nextFinishAction({
      billingSettled: true, firstSale: true, monitoringWeek: true,
    }).domainId,
    "languages",
  );
  assert.equal(
    nextFinishAction({
      billingSettled: true, firstSale: true,
      monitoringWeek: true, nativeReview: true,
    }).domainId,
    "performance",
  );
});

test("copy parity across five languages", () => {
  const reference = Object.keys(FINISH_COPY.fr).sort();
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    assert.deepEqual(Object.keys(FINISH_COPY[locale]).sort(), reference, locale);
    assert.equal(Object.keys(FINISH_COPY[locale].domainNames).length, 10, locale);
    assert.ok(/0[.,]00/.test(FINISH_COPY[locale].lead), locale);
  }
  assert.equal(getFinishCopy("dz"), FINISH_COPY.ar);
  assert.equal(getFinishCopy("xx"), FINISH_COPY.fr);
});

test("finish funnel events are allowlisted", () => {
  for (const event of [
    "finish_view", "finish_quote_click", "finish_test_click",
    "finish_tower_click", "finish_build_click", "finish_domain_click",
  ]) {
    assert.equal(FUNNEL_EVENTS.has(event), true, event);
  }
  assert.equal(FUNNEL_EVENTS.size, 266);
});
