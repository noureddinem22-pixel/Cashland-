import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { RETIRED_PAGES, RETIRED_PAGE_TARGETS, RETIRED_PATHS } from "../lib/seo/retired-pages.js";

const root = new URL("..", import.meta.url).pathname;

function pageFile(path) {
  return `${root}app${path}/page.js`;
}

test("every retired page redirects to an existing page in its own language", () => {
  const targets = new Set(Object.values(RETIRED_PAGE_TARGETS));
  for (const page of RETIRED_PAGES) {
    assert.ok(page.from.startsWith("/"), page.from);
    assert.ok(targets.has(page.to), `${page.from} -> ${page.to} is not a known target`);
    assert.equal(page.locale, page.from.startsWith("/es/") ? "es" : page.from.startsWith("/pt/") ? "pt" : "fr");
    assert.equal(page.to, RETIRED_PAGE_TARGETS[page.locale], page.from);
  }
  // A redirect to a 404 is worse than a 404: the destination must be real.
  for (const target of targets) {
    assert.ok(existsSync(pageFile(target)), `missing destination ${target}`);
  }
});

test("no retired path is duplicated and none is its own destination", () => {
  assert.equal(new Set(RETIRED_PAGES.map((page) => page.from)).size, RETIRED_PAGES.length);
  assert.equal(RETIRED_PATHS.size, RETIRED_PAGES.length);
  for (const page of RETIRED_PAGES) {
    assert.notEqual(page.from, page.to, page.from);
    assert.equal(RETIRED_PATHS.has(page.to), false, `${page.to} is itself retired`);
  }
});

test("a retired page is really gone, not merely redirected", () => {
  for (const page of RETIRED_PAGES) {
    assert.equal(
      existsSync(pageFile(page.from)),
      false,
      `${page.from} still has a page.js: the redirect hides it but the duplicate is back`,
    );
  }
});

test("the consolidation kept the money pages", () => {
  for (const path of ["/flux-financier", "/pricing", "/services", "/outils", "/nexus-control-tower"]) {
    assert.ok(existsSync(pageFile(path)), `missing ${path}`);
    assert.equal(RETIRED_PATHS.has(path), false, `${path} must never be retired`);
  }
});
