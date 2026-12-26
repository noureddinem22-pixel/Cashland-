import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BADGE_COPY,
  buildBadge,
  formatBadgeDate,
  getBadgeCopy,
} from "../lib/commerce-guardian/badge.js";
import { buildExampleReport } from "../lib/commerce-guardian/example.js";
import { isFunnelEvent, summarizeFunnel } from "../lib/funnel.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

const ORIGIN = "https://dahka-chatbot-repaired.vercel.app";

test("badge carries the real score, the test date and the honest mentions", () => {
  const badge = buildBadge({
    score: 82,
    label: "Bon",
    date: "2026-12-26T12:00:00Z",
    locale: "fr",
    origin: ORIGIN,
  });
  assert.equal(badge.ok, true);
  assert.equal(badge.score, 82);
  assert.equal(badge.isoDate, "2026-12-26");
  assert.equal(badge.displayDate, "26/12/2026");
  assert.match(badge.svg, />82</);
  assert.match(badge.svg, /DAHKA SCORE/);
  assert.match(badge.svg, /Testé le 26\/12\/2026/);
  assert.match(badge.svg, /Auto-déclaré par le test DAHKA/);
  assert.match(badge.svg, /Pas une certification/);
  assert.equal(
    badge.verifyUrl,
    `${ORIGIN}/commerce-guardian#exemple-rapport`,
  );
  assert.match(badge.html, new RegExp(`href="${ORIGIN}/commerce-guardian#exemple-rapport"`));
});

test("badge is self-contained: no external resource, no script, no tracker", () => {
  const badge = buildBadge({ score: 59, label: "À améliorer", locale: "fr", origin: ORIGIN });
  assert.equal(badge.ok, true);
  assert.doesNotMatch(badge.svg, /<script|<image|href=|src=|url\(/i);
  // Seule URL réelle : le lien de vérification. Le xmlns SVG est un espace de
  // noms, jamais une ressource chargée.
  const urls = (badge.html.match(/https?:\/\/[^"'\s]+/g) || []).filter(
    (url) => url !== "http://www.w3.org/2000/svg",
  );
  assert.deepEqual(urls, [`${ORIGIN}/commerce-guardian#exemple-rapport`]);
});

test("badge escapes hostile labels and rejects invalid input", () => {
  const badge = buildBadge({
    score: 100,
    label: '"><script>alert(1)</script>',
    locale: "en",
    origin: ORIGIN,
  });
  assert.equal(badge.ok, true);
  assert.equal(badge.html.toLowerCase().includes("<script"), false);
  assert.match(badge.html, /&lt;script&gt;/);

  assert.equal(buildBadge({ score: 101, origin: ORIGIN }).ok, false);
  assert.equal(buildBadge({ score: -1, origin: ORIGIN }).ok, false);
  assert.equal(buildBadge({ score: "abc", origin: ORIGIN }).ok, false);
  assert.equal(buildBadge({ score: 50, date: "not-a-date", origin: ORIGIN }).ok, false);
  assert.equal(buildBadge({ score: 50, origin: "http://evil.example" }).ok, false);
  assert.equal(buildBadge({ score: 50, origin: "javascript:alert(1)" }).ok, false);
  assert.equal(buildBadge({ score: 50 }).ok, false);
});

test("badge copy has FR/EN/AR parity and never claims certification", () => {
  const fr = Object.keys(getBadgeCopy("fr")).sort();
  assert.deepEqual(Object.keys(getBadgeCopy("en")).sort(), fr);
  assert.deepEqual(Object.keys(getBadgeCopy("ar")).sort(), fr);
  assert.deepEqual(Object.keys(getBadgeCopy("dz")).sort(), fr);
  for (const locale of ["fr", "en", "ar"]) {
    const all = Object.values(BADGE_COPY[locale]).join(" ");
    assert.match(all, /149 €|€149/);
    assert.doesNotMatch(all, /certifié|certified|garanti|guaranteed/i);
  }
  assert.equal(formatBadgeDate("2026-12-26", "en"), "2026-12-26");
  assert.equal(formatBadgeDate("2026-12-26", "ar"), "26/12/2026");
});

test("example badge is generated from the real example report engine", () => {
  const example = buildExampleReport("fr");
  const badge = buildBadge({
    score: example.score,
    label: example.label,
    locale: "fr",
    origin: ORIGIN,
  });
  assert.equal(badge.ok, true);
  assert.equal(badge.score, example.score);
});

test("badge page, sitemap, robots and funnel events are wired", () => {
  const page = readFileSync(new URL("../app/badge-dahka-score/page.js", import.meta.url), "utf8");
  assert.match(page, /buildExampleReport/);
  assert.match(page, /badge_view/);
  const client = readFileSync(
    new URL("../app/commerce-guardian/guardian-client.js", import.meta.url),
    "utf8",
  );
  assert.match(client, /buildBadge/);
  assert.match(client, /isSample/);
  assert.match(client, /badge_copied/);
  assert.doesNotMatch(client, /dangerouslySetInnerHTML/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML/);

  const urls = sitemap().map((entry) => entry.url);
  assert.ok(urls.some((url) => url.endsWith("/badge-dahka-score")));
  const allow = robots().rules[0].allow;
  assert.ok(allow.includes("/badge-dahka-score"));

  for (const event of ["badge_view", "badge_test_click", "badge_copied", "badge_downloaded"]) {
    assert.equal(isFunnelEvent(event), true, event);
  }
  const summary = summarizeFunnel([
    { day: "2026-12-26", event: "badge_view", total: 10 },
    { day: "2026-12-26", event: "badge_test_click", total: 4 },
    { day: "2026-12-26", event: "report_generated", total: 8 },
    { day: "2026-12-26", event: "badge_copied", total: 2 },
  ]);
  assert.equal(summary.rates.badge_test_per_view, 40);
  assert.equal(summary.rates.badge_copied_per_report, 25);
});
