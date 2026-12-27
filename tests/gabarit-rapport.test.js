import assert from "node:assert/strict";
import test from "node:test";
import {
  TEMPLATE_COPY,
  TEMPLATE_HEADER_FIELDS,
  TEMPLATE_PROJECTS,
  TEMPLATE_SECTIONS,
  buildProjectReport,
  getTemplateCopy,
  nextTemplateAction,
  summarizeTemplate,
  templateReadiness,
} from "../lib/gabarit-rapport.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("template sections are classified on evidence", () => {
  const summary = summarizeTemplate();
  assert.equal(summary.sections, 8);
  assert.deepEqual(summary.byStatus, {
    confirmed: 5,
    toVerify: 0,
    prepared: 2,
    blocked: 1,
  });
  assert.equal(summary.readinessPct, 75);
  assert.equal(templateReadiness([]), null);
  assert.equal(new Set(TEMPLATE_SECTIONS.map((e) => e.id)).size, 8);
  assert.equal(summary.headerFields, 6);
  assert.equal(TEMPLATE_HEADER_FIELDS.length, 6);
  assert.equal(summary.sectionFields, 32);
});

test("final status per project keeps honest statuses and zero revenue", () => {
  const summary = summarizeTemplate();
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
  assert.ok(TEMPLATE_PROJECTS.every((e) => e.revenueCents === 0));
  const clicDino = TEMPLATE_PROJECTS.find((e) => e.id === "clicDino");
  assert.equal(clicDino.status, "blocked");
  assert.equal(clicDino.path, null);
});

test("report generator fills only proven facts", () => {
  const report = buildProjectReport("commerceGuardian", { branch: "muse/test" });
  assert.ok(report.includes("PROJET : Commerce Guardian"));
  assert.ok(report.includes("BRANCHE : muse/test"));
  assert.ok(report.includes("COMMIT FINAL : à compléter"));
  assert.ok(report.includes("Checklist prouvée : 8/14"));
  assert.ok(report.includes("Revenus réellement constatés : 0,00 €"));
  assert.ok(report.includes("Production : non autorisée sans accord"));
  assert.ok(report.includes("7. STATUT FINAL : CONFIRMÉ"));
  assert.ok(report.includes("Prochaine porte : firstSale"));
  const blocked = buildProjectReport("clicDino");
  assert.ok(blocked.includes("7. STATUT FINAL : BLOQUÉ"));
  assert.ok(blocked.includes("gel assumé"));
  assert.equal(buildProjectReport("unknown"), null);
});

test("next action is deterministic on declared signals", () => {
  assert.equal(nextTemplateAction().gate, "billingSettled");
  assert.equal(nextTemplateAction({ billingSettled: true }).gate, "firstSale");
  assert.equal(
    nextTemplateAction({ billingSettled: true, firstSale: true }).gate,
    "monitoringWeek",
  );
  assert.equal(
    nextTemplateAction({
      billingSettled: true,
      firstSale: true,
      monitoringWeek: true,
    }).gate,
    "workflowsPermission",
  );
  assert.equal(
    nextTemplateAction({
      billingSettled: true,
      firstSale: true,
      monitoringWeek: true,
      workflowsPermission: true,
    }).gate,
    null,
  );
});

test("copy exists in five languages with section name parity", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getTemplateCopy(locale);
    assert.equal(Object.keys(copy.sectionNames).length, 8);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
  }
  assert.equal(getTemplateCopy("dz"), TEMPLATE_COPY.ar);
  assert.equal(getTemplateCopy("xx"), TEMPLATE_COPY.fr);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "template_view",
    "template_quote_click",
    "template_test_click",
    "template_tower_click",
    "template_fulldev_click",
    "template_section_click",
    "template_project_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 203);
});
