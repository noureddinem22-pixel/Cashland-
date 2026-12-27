import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CENTRE_COPY,
  CENTRE_PATH,
  CENTRE_PILLARS,
  CENTRE_ROLES,
  getCentreCopy,
  scoreProject,
  summarizeCentre,
} from "../lib/centre-unifie.js";
import { FUNNEL_EVENTS, isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";

test("centre: 3 piliers, 8 rôles, statuts honnêtes", () => {
  assert.equal(CENTRE_PILLARS.length, 3);
  assert.equal(CENTRE_ROLES.length, 8);
  const summary = summarizeCentre();
  assert.deepEqual(summary.pillarsByStatus, { proven: 2, prepared: 1, absent: 0 });
  assert.deepEqual(summary.rolesByStatus, { proven: 1, prepared: 6, absent: 1 });
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  assert.equal(summary.applications, 15);
});

test("centre: priorisation déterministe sur scores déclarés", () => {
  const summary = summarizeCentre();
  assert.equal(summary.scoresDeclared, true);
  assert.equal(summary.portfolio[0].id, "repairAi");
  assert.equal(summary.portfolio.at(-1).id, "clicDino");
  assert.equal(summary.portfolio.at(-1).decision, "freeze");
  assert.deepEqual(summary.decisions, { transform: 2, prepare: 3, freeze: 1 });
  const scored = scoreProject({ readiness: 100, demand: 100, effort: 0 });
  assert.equal(scored.priority, 100);
  assert.equal(scored.decision, "transform");
  assert.equal(scored.executesAutomatically, false);
  assert.equal(scored.verified, false);
  assert.equal(scoreProject({ readiness: 999, demand: -5, effort: "x" }).priority, 60);
});

test("centre: parité des clés 5 langues", () => {
  const keys = Object.keys(CENTRE_COPY.fr).sort();
  for (const locale of ["en", "ar", "es", "pt"]) {
    assert.deepEqual(Object.keys(CENTRE_COPY[locale]).sort(), keys);
    assert.deepEqual(
      Object.keys(CENTRE_COPY[locale].pillarNames).sort(),
      Object.keys(CENTRE_COPY.fr.pillarNames).sort(),
    );
    assert.deepEqual(
      Object.keys(CENTRE_COPY[locale].roleNames).sort(),
      Object.keys(CENTRE_COPY.fr.roleNames).sort(),
    );
    assert.match(CENTRE_COPY[locale].lead, /0[.,]00/);
  }
  assert.equal(getCentreCopy("dz"), CENTRE_COPY.ar);
  assert.equal(getCentreCopy("xx"), CENTRE_COPY.fr);
  assert.equal(CENTRE_PATH, "/centre-unifie");
});

test("centre: funnel agrégé 8 événements", () => {
  for (const event of [
    "centre_view", "centre_quote_click", "centre_test_click", "centre_tower_click",
    "centre_aura_click", "centre_pillar_click", "centre_role_click", "centre_project_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  assert.equal(FUNNEL_EVENTS.size, 182);
  const summary = summarizeFunnel([
    { event: "centre_view", total: 10 },
    { event: "centre_quote_click", total: 2 },
    { event: "centre_project_click", total: 5 },
  ]);
  assert.equal(summary.rates.centre_quote_per_view, 20);
  assert.equal(summary.rates.centre_project_per_view, 50);
});

test("centre: pages, sitemap et robots reliés", () => {
  const page = readFileSync(new URL("../app/centre-unifie/page.js", import.meta.url), "utf8");
  assert.match(page, /centre_view/);
  assert.match(page, /CENTRE_PILLARS/);
  const sitemap = readFileSync(new URL("../app/sitemap.js", import.meta.url), "utf8");
  assert.match(sitemap, /\/centre-unifie/);
  assert.match(sitemap, /\/es\/centro-unificado/);
  assert.match(sitemap, /\/pt\/centro-unificado/);
  const robots = readFileSync(new URL("../app/robots.js", import.meta.url), "utf8");
  assert.match(robots, /\/centre-unifie/);
});
