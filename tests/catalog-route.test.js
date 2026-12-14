import test from "node:test";
import assert from "node:assert/strict";
import { GET } from "../app/api/catalog/route.js";

const originalFetch = globalThis.fetch;
const originalFeed = process.env.CLIC_DINO_FEED_URL;
const originalHosts = process.env.AFFILIATE_ALLOWED_HOSTS;

function restoreEnv(name, value) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  restoreEnv("CLIC_DINO_FEED_URL", originalFeed);
  restoreEnv("AFFILIATE_ALLOWED_HOSTS", originalHosts);
});

test("returns an empty, unconfigured catalog with no-store", async () => {
  delete process.env.CLIC_DINO_FEED_URL;
  const response = await GET();
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(data.configured, false);
  assert.deepEqual(data.products, []);
});

test("returns normalized products from the configured feed", async () => {
  process.env.CLIC_DINO_FEED_URL = "https://feed.clicdino.com/products.json";
  process.env.AFFILIATE_ALLOWED_HOSTS = "clicdino.com";
  globalThis.fetch = async () =>
    Response.json({
      products: [
        {
          id: "sku-1",
          title: "Sac en toile",
          url: "https://www.clicdino.com/p/sac",
          price: 29.9,
          currency: "EUR",
        },
      ],
    });

  const response = await GET();
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(data.configured, true);
  assert.equal(data.products.length, 1);
  assert.match(data.products[0].affiliateUrl, /utm_source=dahka/);
});

test("maps feed failures to a stable code without leaking details", async () => {
  process.env.CLIC_DINO_FEED_URL = "https://feed.clicdino.com/products.json";
  globalThis.fetch = async () => new Response("boom", { status: 503 });

  const response = await GET();
  const data = await response.json();
  assert.equal(response.status, 502);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(data.code, "CATALOG_UNAVAILABLE");
  assert.deepEqual(data.products, []);
  assert.equal(JSON.stringify(data).includes("boom"), false);
});
