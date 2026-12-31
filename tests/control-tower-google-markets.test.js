import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildGoogleEntity } from "../lib/control-tower/google-entity.js";
import { controlTowerCopy } from "../lib/control-tower/snapshot.js";
import { GET } from "../app/api/control-tower/route.js";

const page = readFileSync(
  new URL("../app/nexus-control-tower/page.js", import.meta.url),
  "utf8",
);
const snapshotSource = readFileSync(
  new URL("../lib/control-tower/snapshot.js", import.meta.url),
  "utf8",
);

const LEGAL = {
  LEGAL_ENTITY_NAME: "DAHKA SAS",
  LEGAL_ENTITY_ADDRESS: "1 rue de la Paix, 75002 Paris",
  LEGAL_CONTACT_EMAIL: "contact@dahka.example",
  LEGAL_PUBLICATION_DIRECTOR: "N. Dahka",
  LEGAL_HOST_NAME: "Vercel Inc.",
  LEGAL_HOST_ADDRESS: "440 N Barranca Ave, Covina, CA",
};

const FULL_ENV = {
  ...LEGAL,
  SITE_URL: "https://dahka.example",
  SEO_SAME_AS: "https://www.linkedin.com/company/dahka",
  GOOGLE_SITE_VERIFICATION: "AbCdEf1234567890_-abcdefghijklmnop",
  SITEMAP_LAST_MODIFIED: "2026-12-31",
};

const GOOGLE_CODES = [
  "ORG_NODE",
  "ORG_HTTPS",
  "ORG_LOGO",
  "ORG_CONTACT",
  "ORG_SAME_AS",
  "ORG_LEGAL_IDENTITY",
  "GOOGLE_SITE_VERIFICATION",
  "SITEMAP_LASTMOD",
  "STRUCTURED_DATA",
];

test("the Google entity reports nine computed checks", () => {
  const entity = buildGoogleEntity({ env: {}, siteUrl: "https://dahka.example" });
  assert.equal(entity.total, 9);
  assert.deepEqual(
    entity.checks.map((check) => check.code),
    GOOGLE_CODES,
  );
});

test("an empty configuration fails closed on the legal identity", () => {
  const entity = buildGoogleEntity({ env: {}, siteUrl: "https://dahka.example" });
  assert.ok(entity.ok < entity.total);
  assert.ok(entity.blockers.some((check) => check.code === "ORG_LEGAL_IDENTITY"));
  assert.equal(entity.entity.legalIdentity, false);
  assert.equal(entity.entity.sameAsCount, 0);
});

test("a complete configuration passes every check", () => {
  const entity = buildGoogleEntity({ env: FULL_ENV, siteUrl: FULL_ENV.SITE_URL });
  assert.deepEqual(
    entity.checks.filter((check) => !check.ok).map((check) => check.code),
    [],
  );
  assert.equal(entity.readinessPercent, 100);
  assert.deepEqual(entity.problems, []);
});

test("a non-https site URL is refused instead of published", () => {
  const entity = buildGoogleEntity({ env: {}, siteUrl: "http://dahka.example" });
  const https = entity.checks.find((check) => check.code === "ORG_HTTPS");
  assert.equal(https.ok, false);
});

test("the entity never echoes a configured value", () => {
  const entity = buildGoogleEntity({ env: FULL_ENV, siteUrl: FULL_ENV.SITE_URL });
  const payload = JSON.stringify(entity);
  for (const value of [
    "contact@dahka.example",
    "linkedin.com/company/dahka",
    FULL_ENV.GOOGLE_SITE_VERIFICATION,
    "1 rue de la Paix",
  ]) {
    assert.equal(payload.includes(value), false, value);
  }
});

test("every Google check has localized copy in fr, en and ar", () => {
  for (const locale of ["fr", "en", "ar"]) {
    const copy = controlTowerCopy(locale);
    assert.deepEqual(Object.keys(copy.google.checks).sort(), [...GOOGLE_CODES].sort());
    for (const code of GOOGLE_CODES) {
      const occurrences = (snapshotSource.match(new RegExp(`\\b${code}:`, "g")) || [])
        .length;
      assert.equal(occurrences, 3, `${code} doit exister en fr, en et ar`);
    }
  }
});

test("every launch wave has localized copy in fr, en and ar", () => {
  const waveIds = ["eurozone", "hard-currency", "gulf", "maghreb", "long-tail"];
  for (const locale of ["fr", "en", "ar"]) {
    const copy = controlTowerCopy(locale);
    assert.deepEqual(Object.keys(copy.waves.wave), waveIds);
  }
});

test("the page renders the entity and the waves, never a typed revenue", () => {
  assert.match(page, /buildGoogleEntity\(\{ env: process\.env \}\)/);
  assert.match(
    page,
    /planMarketLaunch\(\{ env: process\.env, provider: flow\.provider \}\)/,
  );
  assert.match(page, /copy\.google\.checks\[check\.code\]/);
  assert.match(page, /copy\.waves\.wave\[wave\.id\]/);
  assert.match(page, /marketPlan\.summary\.strictReady/);
  assert.equal(/revenus prouvés :\s*[1-9]/i.test(page), false);
});

test("the API serves the entity and the market gate without leaking config", async () => {
  const response = await GET();
  assert.equal(response.headers.get("cache-control"), "no-store");
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.equal(body.google.total, 9);
  assert.equal(body.markets.summary.total, 34);
  assert.equal(body.markets.byWave.length, 5);
  const payload = JSON.stringify(body);
  assert.equal(payload.includes("contact@dahka.example"), false);
});
