import assert from "node:assert/strict";
import test from "node:test";
import {
  REVIEW_CHECKPOINTS,
  getReviewCopy,
  nextReviewAction,
  summarizeReview,
} from "../lib/revue-experte-finale.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("12 closing checkpoints classified on evidence", () => {
  const summary = summarizeReview();
  assert.equal(summary.checkpoints, 12);
  assert.deepEqual(summary.byStatus, { proven: 3, prepared: 5, blocked: 4 });
  assert.equal(summary.readinessPct, 45.8);
  assert.equal(summary.registryApps, 15);
  assert.equal(summary.inProduction, 1);
  assert.equal(summary.inProgress, 13);
  assert.equal(summary.blockedApps, 1);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.checklistProven, 110);
  assert.equal(summary.checklistAbsent, 35);
  assert.equal(summary.checklistToVerify, 65);
  assert.equal(summary.checklistTotal, 210);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
});

test("blocked checkpoints are never linked, next action is billing", () => {
  const summary = summarizeReview();
  assert.equal(summary.linkedCheckpoints, 8);
  assert.equal(new Set(REVIEW_CHECKPOINTS.map((entry) => entry.id)).size, 12);
  for (const entry of REVIEW_CHECKPOINTS) {
    if (entry.status === "blocked") assert.equal(entry.href, null, entry.id);
  }
  assert.deepEqual(
    REVIEW_CHECKPOINTS.filter((entry) => entry.status === "blocked").map(
      (entry) => entry.id,
    ),
    ["billing", "firstSale", "workflows", "clicDino"],
  );
  assert.equal(nextReviewAction().checkpoint, "billing");
  assert.equal(nextReviewAction({ billing: true }).checkpoint, "firstSale");
  assert.equal(
    nextReviewAction({ billing: true, firstSale: true }).checkpoint,
    "workflows",
  );
  assert.equal(
    nextReviewAction({
      billing: true,
      firstSale: true,
      workflows: true,
      clicDino: true,
    }).checkpoint,
    null,
  );
});

test("copy exists in five languages", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getReviewCopy(locale);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("15"));
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
    assert.equal(Object.keys(copy.statuses).length, 3);
    assert.equal(Object.keys(copy.checkpoints).length, 12);
  }
  assert.equal(getReviewCopy("dz").title, getReviewCopy("ar").title);
  assert.equal(getReviewCopy("xx").title, getReviewCopy("fr").title);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "revue_experte_view",
    "revue_experte_quote_click",
    "revue_experte_test_click",
    "revue_experte_tower_click",
    "revue_experte_universe_click",
    "revue_experte_item_click",
    "revue_experte_disclosure_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 259);
});
