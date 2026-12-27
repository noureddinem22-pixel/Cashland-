import assert from "node:assert/strict";
import test from "node:test";
import {
  PROMPT_AUTHORIZATIONS,
  PROMPT_CYCLE,
  PROMPT_PROJECTS,
  PROMPT_TABLE_COLUMNS,
  getPromptCopy,
  nextPromptAction,
  summarizePrompt,
} from "../lib/prompt-maitre.js";
import { FUNNEL_EVENTS, isFunnelEvent } from "../lib/funnel.js";

test("16-step cycle classified on evidence", () => {
  const summary = summarizePrompt();
  assert.equal(summary.cycleSteps, 16);
  assert.deepEqual(summary.byStatus, {
    verified: 5,
    tested: 0,
    prepared: 8,
    blocked: 2,
    unknown: 1,
  });
  assert.equal(summary.readinessPct, 56.3);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.registryApps, 15);
  assert.equal(summary.checklistProven, 110);
  assert.deepEqual(
    PROMPT_CYCLE.filter((s) => s.status === "blocked").map((s) => s.id),
    ["authorization", "monetization"],
  );
  assert.equal(nextPromptAction().step, "authorization");
  assert.equal(nextPromptAction({ authorization: true }).step, "monetization");
});

test("15 priority projects, blocked and unknown never linked", () => {
  const summary = summarizePrompt();
  assert.equal(summary.projects, 15);
  assert.deepEqual(summary.projectByStatus, {
    verified: 1,
    tested: 0,
    prepared: 12,
    blocked: 1,
    unknown: 1,
  });
  assert.equal(summary.linkedProjects, 13);
  assert.equal(new Set(PROMPT_PROJECTS.map((p) => p.id)).size, 15);
  for (const entry of PROMPT_PROJECTS) {
    if (entry.status === "blocked" || entry.status === "unknown") {
      assert.equal(entry.href, null, entry.id);
    }
  }
});

test("central table 9 columns, 13 separate authorizations", () => {
  assert.equal(PROMPT_TABLE_COLUMNS.length, 9);
  assert.equal(PROMPT_AUTHORIZATIONS.length, 13);
});

test("copy exists in five languages", () => {
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getPromptCopy(locale);
    assert.ok(copy.title.length > 0);
    assert.ok(copy.lead.includes("16"));
    assert.ok(copy.lead.includes("0,00") || copy.lead.includes("€0.00"));
    assert.equal(Object.keys(copy.statuses).length, 5);
    assert.equal(Object.keys(copy.steps).length, 16);
  }
  assert.equal(getPromptCopy("dz").title, getPromptCopy("ar").title);
  assert.equal(getPromptCopy("xx").title, getPromptCopy("fr").title);
});

test("funnel events are allowlisted", () => {
  for (const event of [
    "prompt_maitre_view",
    "prompt_maitre_quote_click",
    "prompt_maitre_test_click",
    "prompt_maitre_tower_click",
    "prompt_maitre_universe_click",
    "prompt_maitre_item_click",
    "prompt_maitre_disclosure_click",
  ]) {
    assert.equal(isFunnelEvent(event), true);
  }
  assert.equal(FUNNEL_EVENTS.size, 245);
});
