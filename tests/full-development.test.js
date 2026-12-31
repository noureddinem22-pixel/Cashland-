import assert from "node:assert/strict";
import test from "node:test";
import {
  FULLDEV_COPY,
  FULLDEV_PROJECTS,
  FULLDEV_RULES,
  fullDevReadiness,
  getFullDevCopy,
  nextFullDevAction,
  summarizeFullDev,
} from "../lib/full-development.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("full development rules are classified on evidence", () => {
  const summary = summarizeFullDev();
  assert.equal(summary.rules, 13);
  assert.deepEqual(summary.byStatus, {
    confirmed: 9,
    toVerify: 0,
    prepared: 4,
    blocked: 0,
  });
  assert.equal(summary.readinessPct, 84.6);
  assert.equal(fullDevReadiness([]), null);
  assert.equal(new Set(FULLDEV_RULES.map((e) => e.id)).size, 13);
});

test("per-project report keeps honest statuses and zero revenue", () => {
  const summary = summarizeFullDev();
  assert.equal(summary.projects, 15);
  assert.deepEqual(summary.projectsByStatus, {
    confirmed: 3,
    toVerify: 2,
    prepared: 9,
    blocked: 1,
  });
  assert.equal(summary.checklistProven, 110);
  assert.equal(summary.checklistTotal, 210);
  assert.equal(summary.linkedProjects, 14);
  assert.equal(summary.finishedApps, 0);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.ok(FULLDEV_PROJECTS.every((e) => e.revenueCents === 0));
  const clicDino = FULLDEV_PROJECTS.find((e) => e.id === "clicDino");
  assert.equal(clicDino.status, "blocked");
  assert.equal(clicDino.path, null);
});

test("next action is deterministic on declared signals", () => {
  assert.equal(nextFullDevAction().gate, "billingSettled");
  assert.equal(nextFullDevAction({ billingSettled: true }).gate, "firstSale");
  assert.equal(
    nextFullDevAction({ billingSettled: true, firstSale: true }).gate,
    "monitoringWeek",
  );
  assert.equal(
    nextFullDevAction({
      billingSettled: true,
      firstSale: true,
      monitoringWeek: true,
    }).gate,
    "workflowsPermission",
  );
  assert.equal(
    nextFullDevAction({
      billingSettled: true,
      firstSale: true,
      monitoringWeek: true,
      workflowsPermission: true,
    }).gate,
    null,
  );
});

test("copy exists in five languages with rule name parity", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getFullDevCopy(locale);
    assert.equal(Object.keys(copy.ruleNames).length, 13);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
  }
  assert.equal(getFullDevCopy("dz"), FULLDEV_COPY.ar);
  assert.equal(getFullDevCopy("xx"), FULLDEV_COPY.fr);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "fulldev_view",
    "fulldev_quote_click",
    "fulldev_test_click",
    "fulldev_tower_click",
    "fulldev_schema_click",
    "fulldev_rule_click",
    "fulldev_project_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 266);
});

test("each locale has its own metaTitle so the three indexed URLs never collide", () => {
  // /full-development, /es/desarrollo-completo and /pt/desenvolvimento-completo
  // are all indexable. A shared title is a duplicate-title defect, and an
  // English title on the ES/PT pages is a language mismatch.
  const titles = ["fr", "en", "ar", "es", "pt"].map((l) => getFullDevCopy(l).metaTitle);
  assert.equal(new Set(titles).size, titles.length, `duplicate metaTitle: ${titles}`);
  assert.ok(!/^FULL DEVELOPMENT \| DAHKA$/.test(FULLDEV_COPY.es.metaTitle));
  assert.ok(!/^FULL DEVELOPMENT \| DAHKA$/.test(FULLDEV_COPY.pt.metaTitle));
  assert.match(FULLDEV_COPY.es.metaTitle, /desarrollo completo/);
  assert.match(FULLDEV_COPY.pt.metaTitle, /desenvolvimento completo/);
});
