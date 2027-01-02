import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { compareLastModified } from "../lib/seo/lastmod.js";
import { resolveSitemapLastModified } from "../lib/seo/sitemap.js";

test("a lastmod dated on the content commit is fresh", () => {
  const verdict = compareLastModified("2027-01-01", "2027-01-01T14:11:13-05:00");
  assert.equal(verdict.status, "fresh");
  assert.equal(verdict.daysBehind, 0);
});

test("a lastmod ahead of the content commit is still fresh", () => {
  assert.equal(compareLastModified("2027-02-01", "2027-01-01T09:00:00Z").status, "fresh");
});

test("a lastmod older than the content commit is stale and says by how much", () => {
  const verdict = compareLastModified("2027-01-01", "2027-01-05T09:00:00Z");
  assert.equal(verdict.status, "stale");
  assert.equal(verdict.daysBehind, 4);
});

test("a commit made late in a negative-offset timezone is not a day late", () => {
  // 2027-01-01T19:40:55-05:00 is already 2027-01-02 in UTC, but the commit was
  // made on 2027-01-01: a sitemap dated 2027-01-01 is correct.
  assert.equal(
    compareLastModified("2027-01-01", "2027-01-01T19:40:55-05:00").status,
    "fresh",
  );
  // The same lag seen from a positive offset must stay visible.
  assert.equal(
    compareLastModified("2027-01-01", "2027-01-02T00:30:00-05:00").daysBehind,
    1,
  );
});

test("missing, invalid and undatable values are reported instead of guessed", () => {
  assert.equal(compareLastModified("", "2027-01-01T00:00:00Z").status, "missing");
  assert.equal(compareLastModified("pas une date", "2027-01-01T00:00:00Z").status, "invalid");
  assert.equal(compareLastModified("2027-01-01", "").status, "unknown");
});

test("the shipped vercel.json publishes a date the sitemap can use", () => {
  const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const value = config?.env?.SITEMAP_LAST_MODIFIED;
  assert.match(String(value), /^\d{4}-\d{2}-\d{2}/);
  const resolved = resolveSitemapLastModified({ SITEMAP_LAST_MODIFIED: value });
  assert.ok(resolved instanceof Date, "the sitemap must resolve the configured date");
});
