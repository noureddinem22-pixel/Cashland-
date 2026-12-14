import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAffiliateUrl,
  buildUtmUrl,
  isHostAllowed,
  parseAllowedHosts,
} from "../lib/affiliate/links.js";

test("allowed hosts are normalized and de-duplicated by trimming", () => {
  assert.deepEqual(parseAllowedHosts(" ClicDino.com, .example.fr ,,"), [
    "clicdino.com",
    "example.fr",
  ]);
  assert.deepEqual(parseAllowedHosts(["Shop.Example.fr"]), ["shop.example.fr"]);
  assert.deepEqual(parseAllowedHosts(undefined), []);
});

test("subdomains are allowed but lookalike domains are not", () => {
  const hosts = ["clicdino.com"];
  assert.equal(isHostAllowed("https://www.clicdino.com/p/1", hosts), true);
  assert.equal(isHostAllowed("https://clicdino.com/p/1", hosts), true);
  assert.equal(isHostAllowed("https://clicdino.com.evil.test/p/1", hosts), false);
  assert.equal(isHostAllowed("https://notclicdino.com/p/1", hosts), false);
  assert.equal(isHostAllowed("not a url", hosts), false);
});

test("an empty allowlist does not restrict hosts", () => {
  assert.equal(isHostAllowed("https://any.example/p/1", []), true);
});

test("utm parameters are appended and encoded", () => {
  const url = buildUtmUrl(
    "https://clicdino.com/produit/42?ref=abc",
    { source: "tiktok", medium: "social", campaign: "noel 2026", content: "bio" },
    { allowedHosts: ["clicdino.com"] },
  );
  assert.ok(url);
  const parsed = new URL(url);
  assert.equal(parsed.hostname, "clicdino.com");
  assert.equal(parsed.searchParams.get("ref"), "abc");
  assert.equal(parsed.searchParams.get("utm_source"), "tiktok");
  assert.equal(parsed.searchParams.get("utm_medium"), "social");
  assert.equal(parsed.searchParams.get("utm_campaign"), "noel 2026");
  assert.equal(parsed.searchParams.get("utm_content"), "bio");
});

test("existing utm values are overwritten, not duplicated", () => {
  const url = buildAffiliateUrl(
    "https://clicdino.com/p/1?utm_source=old",
    { utm_source: "new" },
    { allowedHosts: [] },
  );
  assert.equal(new URL(url).searchParams.getAll("utm_source").length, 1);
  assert.equal(new URL(url).searchParams.get("utm_source"), "new");
});

test("non-https, credentialed and disallowed URLs are rejected", () => {
  assert.equal(buildUtmUrl("http://clicdino.com/p/1", { source: "tiktok" }), null);
  assert.equal(buildUtmUrl("https://user:pass@clicdino.com/p/1", { source: "t" }), null);
  assert.equal(
    buildUtmUrl(
      "https://evil.test/p/1",
      { source: "tiktok" },
      { allowedHosts: ["clicdino.com"] },
    ),
    null,
  );
  assert.equal(buildUtmUrl("not a url", { source: "tiktok" }), null);
});

test("unsafe parameter names and empty values are ignored", () => {
  const url = buildAffiliateUrl(
    "https://clicdino.com/p/1",
    { "bad key": "x", "<script>": "y", utm_source: "   ", utm_medium: "social" },
    { allowedHosts: [] },
  );
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get("bad key"), null);
  assert.equal(parsed.searchParams.get("<script>"), null);
  assert.equal(parsed.searchParams.get("utm_source"), null);
  assert.equal(parsed.searchParams.get("utm_medium"), "social");
});

test("long values are clamped and control characters stripped", () => {
  const url = buildAffiliateUrl(
    "https://clicdino.com/p/1",
    { utm_campaign: `a\u0000b${"x".repeat(300)}` },
    { allowedHosts: [] },
  );
  const value = new URL(url).searchParams.get("utm_campaign");
  assert.equal(value.length, 120);
  assert.equal(value.includes("\u0000"), false);
});
