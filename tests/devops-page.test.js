import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DEVOPS_COPY, devopsCopy, normalizeDevopsLocale } from "../lib/devops/copy.js";
import { DEVOPS_STATUSES } from "../lib/devops/engine.js";

const pageUrl = new URL("../app/devops-center/page.js", import.meta.url);
const consoleUrl = new URL("../app/devops-center/devops-console.js", import.meta.url);
const routeUrl = new URL("../app/api/devops/route.js", import.meta.url);

const STATUS_CODES = [
  "healthy",
  "watch",
  "broken",
  "unverified",
  "unconfigured",
  "error",
];
const CI_CODES = ["CI_PASSING", "CI_FAILING", "CI_RUNNING", "CI_UNKNOWN"];
const ACTION_CODES = [
  "fix_failing_ci",
  "wait_for_ci",
  "verify_workflow_coverage",
  "review_stale_pr",
  "confirm_branch_activity",
  "restore_repo_access",
  "set_devops_repos",
  "verify_manually",
];
const OWNER_CODES = ["agent", "owner"];
const ERROR_CODES = [
  "CROSS_ORIGIN_FORBIDDEN",
  "DEVOPS_REPOS_INVALID",
  "GITHUB_UPSTREAM_ERROR",
  "NETWORK_ERROR",
  "DEVOPS_UNAVAILABLE",
];

function shape(value) {
  if (Array.isArray(value)) return ["array", value.length ? shape(value[0]) : null];
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, shape(value[key])]),
    );
  }
  return typeof value;
}

test("FR, EN and AR copy expose exactly the same keys", () => {
  const reference = JSON.stringify(shape(DEVOPS_COPY.fr));
  assert.equal(JSON.stringify(shape(DEVOPS_COPY.en)), reference);
  assert.equal(JSON.stringify(shape(DEVOPS_COPY.ar)), reference);
});

test("copy covers every status, CI code, action, owner and error with non-empty text", () => {
  for (const [locale, copy] of Object.entries(DEVOPS_COPY)) {
    for (const code of STATUS_CODES) {
      assert.ok(copy.status[code], `${locale}.status.${code}`);
    }
    for (const code of CI_CODES) {
      assert.ok(copy.ci[code], `${locale}.ci.${code}`);
    }
    for (const code of ACTION_CODES) {
      assert.ok(copy.actions[code], `${locale}.actions.${code}`);
    }
    for (const code of OWNER_CODES) {
      assert.ok(copy.owners[code], `${locale}.owners.${code}`);
    }
    for (const code of ERROR_CODES) {
      assert.ok(copy.error[code], `${locale}.error.${code}`);
    }
    for (const key of ["metaTitle", "metaDescription", "title", "lead", "fetchedAt"]) {
      assert.ok(copy[key], `${locale}.${key}`);
    }
    assert.ok(copy.limits.items.length > 0, `${locale}.limits.items`);
  }
});

test("every engine status has copy in every locale", () => {
  for (const status of DEVOPS_STATUSES) {
    for (const [locale, copy] of Object.entries(DEVOPS_COPY)) {
      assert.ok(copy.status[status], `${locale}.status.${status}`);
    }
  }
});

test("dz reuses the Arabic copy and an unknown locale falls back to French", () => {
  assert.equal(devopsCopy("dz"), DEVOPS_COPY.ar);
  assert.equal(devopsCopy("ar"), DEVOPS_COPY.ar);
  assert.equal(devopsCopy("en"), DEVOPS_COPY.en);
  assert.equal(devopsCopy("de"), DEVOPS_COPY.fr);
  assert.equal(devopsCopy(undefined), DEVOPS_COPY.fr);
});

test("only the four UI locales are normalised", () => {
  for (const locale of ["fr", "en", "ar", "dz"]) {
    assert.equal(normalizeDevopsLocale(locale), locale);
  }
  for (const locale of ["es", "pt", "de", null]) {
    assert.equal(normalizeDevopsLocale(locale), "fr");
  }
});

test("no locale claims the module can write, deploy or merge", () => {
  for (const [locale, copy] of Object.entries(DEVOPS_COPY)) {
    for (const action of Object.values(copy.actions)) {
      assert.doesNotMatch(
        action,
        /^(déployer|deploy|merge|fusionner|نشر)/i,
        `${locale}: ${action}`,
      );
    }
    assert.ok(
      copy.limits.items.some((item) => /écriture|writes|كتابة/i.test(item)),
      `${locale} must state the module does not write`,
    );
  }
});

test("the page is private and the route is a thin wrapper", async () => {
  const page = await readFile(pageUrl, "utf8");
  assert.match(page, /robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/);
  assert.match(page, /export const dynamic = "force-dynamic"/);

  const route = await readFile(routeUrl, "utf8");
  assert.match(route, /createDevopsHandler/);
  assert.ok(route.trim().split("\n").length < 12, "route must stay a thin wrapper");

  const client = await readFile(consoleUrl, "utf8");
  assert.match(client, /cache:\s*"no-store"/);
  assert.match(client, /\/api\/devops/);
});

test("the module is not advertised in the sitemap", async () => {
  const sitemap = await readFile(new URL("../app/sitemap.js", import.meta.url), "utf8");
  assert.doesNotMatch(sitemap, /devops/);
});
