import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";
import { RETIRED_PATHS } from "../lib/seo/retired-pages.js";
import { APP_SLUGS } from "../lib/apps/registry.js";
import { getSiteUrl } from "../lib/site.js";

const ENV_KEYS = [
  "SITE_URL",
  "BILLING_SITE_URL",
  "LEGAL_ENTITY_NAME",
  "LEGAL_ENTITY_ADDRESS",
  "LEGAL_CONTACT_EMAIL",
  "LEGAL_PUBLICATION_DIRECTOR",
  "LEGAL_HOST_NAME",
  "LEGAL_HOST_ADDRESS",
  "CLIC_DINO_FEED_URL",
];

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
}

afterEach(reset);

test("site URL prefers SITE_URL and rejects insecure hosts", () => {
  reset();
  assert.equal(getSiteUrl({}), "https://dahka-chatbot-repaired.vercel.app");
  assert.equal(getSiteUrl({ SITE_URL: "https://dahka.test/path" }), "https://dahka.test");
  assert.equal(
    getSiteUrl({ SITE_URL: "http://dahka.test" }),
    "https://dahka-chatbot-repaired.vercel.app",
  );
  assert.equal(
    getSiteUrl({ SITE_URL: "http://localhost:3000" }),
    "http://localhost:3000",
  );
});

test("robots allows what the sitemap advertises and blocks the API", () => {
  process.env.SITE_URL = "https://dahka.test";
  const value = robots();
  assert.equal(value.rules.length, 1);
  assert.equal(value.rules[0].userAgent, "*");
  assert.deepEqual(value.rules[0].disallow, ["/api/"]);
  assert.equal(value.sitemap, "https://dahka.test/sitemap.xml");

  const allow = value.rules[0].allow;
  assert.equal(allow.length, new Set(allow).size, "allowlist must not repeat a path");

  // The invariant that matters: every page the sitemap advertises is explicitly
  // allowed. A hand-kept list once missed 30 pages, /pricing included.
  const sitemapPaths = sitemap().map((entry) => new URL(entry.url).pathname);
  assert.deepEqual(
    sitemapPaths.filter((path) => !allow.includes(path)),
    [],
  );

  // Private surfaces stay out of the allowlist.
  for (const path of ["/compte", "/organigramme", "/dahka-os"]) {
    assert.equal(allow.includes(path), false, path);
  }
  for (const path of ["/", "/services", "/outils", "/marge"]) {
    assert.equal(allow.includes(path), true, path);
  }
});

test("sitemap lists the money pages, never a retired one, and skips legal pages until configured", () => {
  process.env.SITE_URL = "https://dahka.test";
  const entries = sitemap();
  const paths = entries.map((entry) => new URL(entry.url).pathname);

  // The money path and the free tools are the pages that must never disappear.
  for (const path of [
    "/",
    "/pricing",
    "/services",
    "/outils",
    "/marge",
    "/tva",
    "/roas",
    "/apps",
    "/flux-financier",
    "/revenus-international",
    "/nexus-control-tower",
  ]) {
    assert.ok(paths.includes(path), `sitemap is missing ${path}`);
  }
  for (const slug of APP_SLUGS) {
    assert.ok(paths.includes(`/apps/${slug}`), `sitemap is missing /apps/${slug}`);
  }

  // A retired page must never be advertised again: without this, the 301 would
  // still be crawled as a live URL and the consolidation would undo itself.
  for (const retired of RETIRED_PATHS) {
    assert.equal(paths.includes(retired), false, `retired page still in the sitemap: ${retired}`);
  }

  assert.equal(
    paths.some((path) => path.startsWith("/api/")),
    false,
    "an API route must never be advertised",
  );
  assert.equal(new Set(paths).size, paths.length, "duplicate sitemap entry");
  for (const entry of entries) {
    assert.match(entry.url, /^https:\/\/dahka\.test\//);
  }
  for (const path of ["/confidentialite", "/mentions-legales", "/cgv"]) {
    assert.equal(paths.includes(path), false, path);
  }
});

function hasExactUrl(urls, expected) {
  return urls.some((url) => url === expected);
}

test("sitemap adds the product catalog only when the feed is configured", () => {
  reset();
  process.env.SITE_URL = "https://dahka.test";
  assert.equal(
    sitemap().some((entry) => entry.url.endsWith("/produits")),
    false,
  );

  process.env.CLIC_DINO_FEED_URL = "https://feed.test/products.json";
  const urls = sitemap().map((entry) => entry.url);
  assert.equal(hasExactUrl(urls, "https://dahka.test/produits"), true);
});

test("sitemap adds legal pages only when the legal identity is complete", () => {
  process.env.SITE_URL = "https://dahka.test";
  process.env.LEGAL_ENTITY_NAME = "DAHKA";
  process.env.LEGAL_ENTITY_ADDRESS = "1 rue Test, Paris";
  process.env.LEGAL_CONTACT_EMAIL = "contact@dahka.test";
  process.env.LEGAL_PUBLICATION_DIRECTOR = "Amina Test";
  process.env.LEGAL_HOST_NAME = "Vercel";
  process.env.LEGAL_HOST_ADDRESS = "1 place Test, Paris";

  const urls = sitemap().map((entry) => entry.url);
  assert.equal(hasExactUrl(urls, "https://dahka.test/cgv"), true);
  assert.equal(hasExactUrl(urls, "https://dahka.test/confidentialite"), true);
  assert.equal(hasExactUrl(urls, "https://dahka.test/mentions-legales"), true);
  assert.equal(hasExactUrl(urls, "https://dahka.test/contact"), true);
});
