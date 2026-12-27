import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  PLATFORM_COPY,
  PLATFORM_ES_PATH,
  PLATFORM_PATH,
  PLATFORM_PT_PATH,
  getPlatformCopy,
  summarizePlatform,
} from "../lib/platform-one-universe.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

test("platform links 15 apps, mapped systems and first engine on proof", () => {
  assert.equal(PLATFORM_PATH, "/plateforme-one-universe");
  assert.equal(PLATFORM_ES_PATH, "/es/plataforma-one-universe");
  assert.equal(PLATFORM_PT_PATH, "/pt/plataforma-one-universe");
  const summary = summarizePlatform();
  assert.equal(summary.applications, 15);
  assert.equal(summary.linkedApplications, 14);
  assert.equal(summary.blockedApplications, 1);
  assert.equal(summary.provenCriteria, 110);
  assert.equal(summary.absentCriteria, 35);
  assert.equal(summary.toVerifyCriteria, 65);
  assert.equal(summary.totalCriteria, 210);
  assert.equal(summary.mappedSystems, 24);
  assert.equal(summary.declaredSystems, 37);
  assert.equal(summary.unmappedDeclared, 13);
  assert.equal(summary.firstEngineId, "commerce-guardian");
  assert.equal(summary.secondProductId, "nexus-repair-ai");
  assert.equal(summary.provenRevenueCents, 0);
  assert.equal(summary.provenSales, 0);
});

test("platform copy has 5-language parity and no promise", () => {
  const fr = Object.keys(getPlatformCopy("fr")).sort();
  for (const locale of ["en", "ar", "es", "pt"]) {
    assert.deepEqual(Object.keys(getPlatformCopy(locale)).sort(), fr, locale);
    assert.deepEqual(
      Object.keys(getPlatformCopy(locale).statuses).sort(),
      Object.keys(getPlatformCopy("fr").statuses).sort(),
      locale,
    );
  }
  assert.equal(getPlatformCopy("dz"), PLATFORM_COPY.ar);
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const text = JSON.stringify(getPlatformCopy(locale));
    assert.match(text, /149/);
    assert.match(text, /0,00|0\.00/);
    assert.doesNotMatch(text, /garanti|guaranteed|garantizado|garantido|مضمون/i);
  }
});

test("platform funnel events, sitemap, robots and pages are wired", () => {
  for (const event of [
    "platform_view",
    "platform_quote_click",
    "platform_test_click",
    "platform_tower_click",
    "platform_infra_click",
    "platform_app_click",
  ]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const summary = summarizeFunnel([
    { event: "platform_view", total: 10 },
    { event: "platform_quote_click", total: 2 },
    { event: "platform_app_click", total: 5 },
  ]);
  assert.equal(summary.rates.platform_quote_per_view, 20);
  assert.equal(summary.rates.platform_app_per_view, 50);
  const paths = sitemap().map((entry) => new URL(entry.url).pathname);
  for (const path of [PLATFORM_PATH, PLATFORM_ES_PATH, PLATFORM_PT_PATH]) {
    assert.ok(paths.includes(path), path);
  }
  const rules = JSON.stringify(robots());
  for (const path of [PLATFORM_PATH, PLATFORM_ES_PATH, PLATFORM_PT_PATH]) {
    assert.ok(rules.includes(path), path);
  }
  const page = readFileSync(
    new URL("../app/plateforme-one-universe/page.js", import.meta.url),
    "utf8",
  );
  assert.match(page, /platform_view/);
  assert.match(page, /CONTROL_TOWER_SNAPSHOT\.apps\.map/);
  assert.match(page, /hreflang|alternates/);
});
