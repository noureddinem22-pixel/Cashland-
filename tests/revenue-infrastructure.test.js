import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  INFRA_COPY,
  INFRA_ES_PATH,
  INFRA_PATH,
  INFRA_PT_PATH,
  INFRA_SYSTEMS,
  getInfraCopy,
  summarizeInfra,
} from "../lib/revenue-infrastructure.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("infra registry maps only proven, prepared or absent systems", () => {
  assert.equal(INFRA_PATH, "/infrastructure-revenus");
  assert.equal(INFRA_ES_PATH, "/es/infraestructura-ingresos");
  assert.equal(INFRA_PT_PATH, "/pt/infraestrutura-receitas");
  const summary = summarizeInfra();
  // 37 systems and 5 capabilities are declared but unnamed in the
  // mission: they are never invented nor counted as existing.
  assert.equal(summary.declaredSystems, 37);
  assert.equal(summary.declaredCapacities, 5);
  assert.equal(summary.namedSystems, 0);
  assert.equal(summary.namedCapacities, 0);
  assert.equal(summary.mappedSystems, 24);
  assert.equal(summary.unmappedDeclared, 13);
  assert.deepEqual(summary.byStatus, { proven: 10, prepared: 7, absent: 7 });
  assert.deepEqual(summary.byCategory, {
    build: 7,
    automate: 4,
    secure: 4,
    monetize: 9,
  });
  assert.equal(summary.provenAutomations, 5);
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
  const ids = new Set();
  for (const entry of INFRA_SYSTEMS) {
    assert.ok(!ids.has(entry.id), entry.id);
    ids.add(entry.id);
    if (entry.status === "absent") assert.equal(entry.href, null, entry.id);
    if (entry.href) assert.match(entry.href, /^\//, entry.id);
  }
});

test("infra copy has 5-language parity and no promise", () => {
  const fr = Object.keys(getInfraCopy("fr")).sort();
  for (const locale of ["en", "ar", "es", "pt"]) {
    assert.deepEqual(Object.keys(getInfraCopy(locale)).sort(), fr, locale);
    for (const dict of ["categories", "statuses", "evidence", "gates", "names"]) {
      assert.deepEqual(
        Object.keys(INFRA_COPY[locale][dict]).sort(),
        Object.keys(INFRA_COPY.fr[dict]).sort(),
        `${locale}.${dict}`,
      );
    }
  }
  assert.deepEqual(Object.keys(getInfraCopy("dz")).sort(), fr);
  // Every mapped system has a name in every language.
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    assert.deepEqual(
      Object.keys(INFRA_COPY[locale].names).sort(),
      INFRA_SYSTEMS.map((entry) => entry.id).sort(),
      locale,
    );
    const all = JSON.stringify(INFRA_COPY[locale]);
    assert.match(all, /149 €|€149/);
    assert.match(all, /0,00 €|€0\.00/);
    assert.doesNotMatch(all, /buy\.stripe\.com/);
  }
  assert.match(INFRA_COPY.fr.honestBody, /Aucun montant/);
  assert.match(INFRA_COPY.fr.lead, /37 systèmes/);
});

test("infra pages, sitemap, robots and funnel are wired", () => {
  const page = readFileSync(
    new URL("../app/infrastructure-revenus/page.js", import.meta.url),
    "utf8",
  );
  for (const event of [
    "infra_view",
    "infra_quote_click",
    "infra_test_click",
    "infra_flux_click",
    "infra_fonds_click",
    "infra_system_click",
  ]) {
    assert.match(page, new RegExp(event));
    assert.equal(isFunnelEvent(event), true, event);
  }
  assert.doesNotMatch(page, /dangerouslySetInnerHTML|buy\.stripe\.com/);
  const urls = sitemap().map((entry) => entry.url);
  for (const path of [INFRA_PATH, INFRA_ES_PATH, INFRA_PT_PATH]) {
    assert.ok(urls.some((url) => url.endsWith(path)), path);
    assert.ok(robots().rules[0].allow.includes(path), path);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-27", event: "infra_view", total: 20 },
    { day: "2026-12-27", event: "infra_quote_click", total: 5 },
    { day: "2026-12-27", event: "infra_system_click", total: 10 },
  ]);
  assert.equal(summary.rates.infra_quote_per_view, 25);
  assert.equal(summary.rates.infra_system_per_view, 50);
});
