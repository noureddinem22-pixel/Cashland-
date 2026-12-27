import assert from "node:assert/strict";
import test from "node:test";
import {
  APP_WEBSITES,
  DEV_TOTAL_COPY,
  devTotalReadiness,
  getDevTotalCopy,
  nextDevTotalAction,
  summarizeDevTotal,
} from "../lib/dev-total-affiliation.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("every application has a website status on evidence", () => {
  const summary = summarizeDevTotal();
  assert.equal(summary.applications, 15);
  assert.equal(summary.linkedWebsites, 14);
  assert.equal(summary.blockedWebsites, 1);
  assert.deepEqual(summary.byStatus, {
    "EN PRODUCTION": 1,
    "EN COURS": 13,
    "BLOQUÉ": 1,
  });
  assert.equal(summary.provenCriteria, 110);
  assert.equal(summary.totalCriteria, 210);
  assert.equal(new Set(APP_WEBSITES.map((e) => e.id)).size, 15);
  const clic = APP_WEBSITES.find((e) => e.id === "clic-dino");
  assert.equal(clic.path, null);
  assert.equal(clic.affiliation, "blocked");
  assert.equal(devTotalReadiness([]), null);
});

test("affiliation is prepared without any commission promised", () => {
  const summary = summarizeDevTotal();
  assert.deepEqual(summary.affiliationByStatus, {
    prepared: 1,
    toVerify: 13,
    blocked: 1,
  });
  assert.equal(summary.readinessPct, 60.8);
  assert.equal(summary.affiliationActive, false);
  assert.equal(summary.partnerLinksIssued, 0);
  assert.equal(summary.commissionsPromised, 0);
  assert.equal(summary.commissionsPaidCents, 0);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.payingCustomers, 0);
  const guardian = APP_WEBSITES.find((e) => e.id === "commerce-guardian");
  assert.equal(guardian.affiliation, "prepared");
  assert.equal(guardian.path, "/commerce-guardian");
});

test("next action activates affiliation only after proven gates", () => {
  assert.equal(nextDevTotalAction().gate, "billingSettled");
  assert.equal(nextDevTotalAction({ billingSettled: true }).gate, "firstSale");
  assert.equal(
    nextDevTotalAction({ billingSettled: true, firstSale: true }).gate,
    "signedTerms",
  );
  assert.equal(
    nextDevTotalAction({
      billingSettled: true,
      firstSale: true,
      signedTerms: true,
    }).gate,
    "clicDinoDecision",
  );
  assert.equal(
    nextDevTotalAction({
      billingSettled: true,
      firstSale: true,
      signedTerms: true,
      clicDinoDecision: true,
    }).gate,
    null,
  );
});

test("copy exists in five languages", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getDevTotalCopy(locale);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
    assert.equal(Object.keys(copy.statuses).length, 3);
    assert.equal(Object.keys(copy.affiliationStatuses).length, 3);
  }
  assert.equal(getDevTotalCopy("dz"), DEV_TOTAL_COPY.ar);
  assert.equal(getDevTotalCopy("xx"), DEV_TOTAL_COPY.fr);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "dev_total_view",
    "dev_total_quote_click",
    "dev_total_test_click",
    "dev_total_affiliation_click",
    "dev_total_tower_click",
    "dev_total_app_click",
    "dev_total_disclosure_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 252);
});
