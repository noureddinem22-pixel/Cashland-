import test from "node:test";
import assert from "node:assert/strict";
import {
  CATALOG_LIMITS,
  CatalogError,
  buildCatalog,
  fetchCatalog,
  normalizeProduct,
} from "../lib/catalog/feed.js";

const HOSTS = ["clicdino.com"];

function product(overrides = {}) {
  return {
    id: "sku-1",
    title: "Sac en toile",
    url: "https://www.clicdino.com/p/sac",
    price: 29.9,
    currency: "eur",
    ...overrides,
  };
}

test("a valid product is normalized", () => {
  const result = normalizeProduct(
    product({
      description: "  Un   sac\nsolide  ",
      brand: "Clic Dino",
      image: "https://cdn.clicdino.com/sac.jpg",
    }),
    { allowedHosts: HOSTS },
  );
  assert.equal(result.id, "sku-1");
  assert.equal(result.title, "Sac en toile");
  assert.equal(result.currency, "EUR");
  assert.equal(result.price, 29.9);
  assert.equal(result.description, "Un sac solide");
  assert.equal(result.brand, "Clic Dino");
  assert.equal(result.imageUrl, "https://cdn.clicdino.com/sac.jpg");
  assert.equal(result.inStock, true);
  assert.match(result.affiliateUrl, /utm_source=dahka/);
  assert.match(result.affiliateUrl, /utm_medium=affiliate/);
});

test("no tracked link is emitted without an allowed host list", () => {
  const result = normalizeProduct(product());
  assert.ok(result);
  assert.equal(result.affiliateUrl, null);
});

test("products outside the allowed hosts keep their url but get no tracked link", () => {
  const result = normalizeProduct(product({ url: "https://elsewhere.test/p/1" }), {
    allowedHosts: HOSTS,
  });
  assert.equal(result.affiliateUrl, null);
});

test("invalid products are rejected", () => {
  const cases = [
    product({ id: "" }),
    product({ title: "   " }),
    product({ url: "http://www.clicdino.com/p/sac" }),
    product({ url: "https://user:pass@www.clicdino.com/p/sac" }),
    product({ url: "javascript:alert(1)" }),
    product({ price: -1 }),
    product({ price: "" }),
    product({ price: "abc" }),
    product({ price: CATALOG_LIMITS.maxPrice + 1 }),
    product({ currency: "EURO" }),
    product({ currency: "" }),
    null,
    "sku-1",
  ];
  for (const item of cases) {
    assert.equal(normalizeProduct(item, { allowedHosts: HOSTS }), null);
  }
});

test("prices accept comma decimals and are rounded to cents", () => {
  assert.equal(normalizeProduct(product({ price: "12,505" })).price, 12.51);
  assert.equal(normalizeProduct(product({ price: "0" })).price, 0);
});

test("long fields are truncated", () => {
  const result = normalizeProduct(
    product({
      title: "t".repeat(400),
      description: "d".repeat(2000),
    }),
  );
  assert.equal(result.title.length, CATALOG_LIMITS.maxTitleLength);
  assert.equal(result.description.length, CATALOG_LIMITS.maxDescriptionLength);
});

test("catalog accepts an array or a products wrapper and skips duplicates", () => {
  const payload = { products: [product(), product({ id: "sku-2" }), product()] };
  const { products, skipped } = buildCatalog(payload, { allowedHosts: HOSTS });
  assert.deepEqual(
    products.map((item) => item.id),
    ["sku-1", "sku-2"],
  );
  assert.equal(skipped, 1);

  const arrayForm = buildCatalog([product({ id: "sku-9" })], { allowedHosts: HOSTS });
  assert.equal(arrayForm.products.length, 1);
});

test("a Shopify products.json payload is normalized", () => {
  const payload = {
    products: [
      {
        id: 123,
        title: "Dahka Pro — Kit devis",
        handle: "dahka-pro-kit-devis",
        body_html: "<p>Kit <strong>devis</strong> et facturation</p>",
        vendor: "DAHKA",
        images: [{ src: "https://cdn.shopify.com/kit.jpg" }],
        variants: [
          { price: "9.90", available: false },
          { price: "6.90", available: true },
        ],
      },
    ],
  };
  const { products, skipped } = buildCatalog(payload, {
    allowedHosts: ["dahka-shop-store-2.myshopify.com"],
    feedUrl: "https://dahka-shop-store-2.myshopify.com/products.json",
    defaultCurrency: "EUR",
  });
  assert.equal(skipped, 0);
  assert.equal(products[0].id, "123");
  assert.equal(products[0].title, "Dahka Pro — Kit devis");
  assert.equal(
    products[0].url,
    "https://dahka-shop-store-2.myshopify.com/products/dahka-pro-kit-devis",
  );
  assert.equal(products[0].price, 6.9);
  assert.equal(products[0].currency, "EUR");
  assert.equal(products[0].description, "Kit devis et facturation");
  assert.equal(products[0].inStock, true);
  assert.match(products[0].affiliateUrl, /utm_source=dahka/);
});

test("Shopify products are skipped without a currency", () => {
  const payload = {
    products: [
      {
        id: 123,
        title: "Dahka Pro",
        handle: "dahka-pro",
        variants: [{ price: "6.90", available: true }],
      },
    ],
  };
  const { products, skipped } = buildCatalog(payload, {
    feedUrl: "https://dahka-shop-store-2.myshopify.com/products.json",
  });
  assert.equal(products.length, 0);
  assert.equal(skipped, 1);
});

test("catalog is capped", () => {
  const items = Array.from({ length: 5 }, (_, index) => product({ id: `sku-${index}` }));
  const { products } = buildCatalog(items, { maxProducts: 2 });
  assert.equal(products.length, 2);
});

test("an invalid payload shape is a typed error", () => {
  assert.throws(
    () => buildCatalog({ items: [] }),
    (error) => error instanceof CatalogError && error.code === "CATALOG_INVALID_SHAPE",
  );
});

test("the catalog stays unconfigured and empty without a feed url", async () => {
  const result = await fetchCatalog({
    env: {},
    fetchImpl: () => assert.fail("no fetch"),
  });
  assert.deepEqual(result, { configured: false, products: [], skipped: 0 });
});

test("a non-https feed url is rejected before any request", async () => {
  await assert.rejects(
    fetchCatalog({
      env: { CLIC_DINO_FEED_URL: "http://feed.clicdino.com/products.json" },
      fetchImpl: () => assert.fail("no fetch"),
    }),
    (error) => error.code === "CATALOG_FEED_INVALID",
  );
});

test("a feed host outside the allowlist is rejected", async () => {
  await assert.rejects(
    fetchCatalog({
      env: {
        CLIC_DINO_FEED_URL: "https://feed.evil.test/products.json",
        AFFILIATE_ALLOWED_HOSTS: "clicdino.com",
      },
      fetchImpl: () => assert.fail("no fetch"),
    }),
    (error) => error.code === "CATALOG_HOST_NOT_ALLOWED",
  );
});

test("a healthy feed returns normalized products", async () => {
  const calls = [];
  const result = await fetchCatalog({
    env: {
      CLIC_DINO_FEED_URL: "https://feed.clicdino.com/products.json",
      AFFILIATE_ALLOWED_HOSTS: "clicdino.com",
    },
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return Response.json({ products: [product()] });
    },
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.cache, "no-store");
  assert.equal(result.configured, true);
  assert.equal(result.products.length, 1);
  assert.match(result.products[0].affiliateUrl, /utm_source=dahka/);
});

test("a Shopify feed uses CLIC_DINO_FEED_CURRENCY", async () => {
  const result = await fetchCatalog({
    env: {
      CLIC_DINO_FEED_URL: "https://shop.myshopify.com/products.json",
      CLIC_DINO_FEED_CURRENCY: "EUR",
      AFFILIATE_ALLOWED_HOSTS: "shop.myshopify.com",
    },
    fetchImpl: async () =>
      Response.json({
        products: [
          {
            id: 1,
            title: "Produit",
            handle: "produit",
            variants: [{ price: "4.90", available: true }],
          },
        ],
      }),
  });
  assert.equal(result.configured, true);
  assert.equal(result.products[0].currency, "EUR");
  assert.equal(result.products[0].price, 4.9);
});

test("feed failures map to typed errors", async () => {
  const env = { CLIC_DINO_FEED_URL: "https://feed.clicdino.com/products.json" };

  await assert.rejects(
    fetchCatalog({ env, fetchImpl: async () => new Response("nope", { status: 500 }) }),
    (error) => error.code === "CATALOG_UNAVAILABLE",
  );

  await assert.rejects(
    fetchCatalog({ env, fetchImpl: async () => new Response("<html>", { status: 200 }) }),
    (error) => error.code === "CATALOG_INVALID_JSON",
  );

  await assert.rejects(
    fetchCatalog({
      env,
      fetchImpl: async () => {
        throw new Error("network down");
      },
    }),
    (error) => error.code === "CATALOG_UNAVAILABLE",
  );
});

test("oversized feeds are rejected by declared length or body size", async () => {
  const env = { CLIC_DINO_FEED_URL: "https://feed.clicdino.com/products.json" };

  await assert.rejects(
    fetchCatalog({
      env,
      fetchImpl: async () => ({
        ok: true,
        headers: { get: () => String(CATALOG_LIMITS.maxFeedBytes + 1) },
        text: async () => "{}",
      }),
    }),
    (error) => error.code === "CATALOG_TOO_LARGE",
  );

  await assert.rejects(
    fetchCatalog({
      env,
      fetchImpl: async () => new Response("x".repeat(CATALOG_LIMITS.maxFeedBytes + 1)),
    }),
    (error) => error.code === "CATALOG_TOO_LARGE",
  );
});
