import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import nextConfig from "../next.config.mjs";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";
import { GET as getHealth } from "../app/api/health/route.js";
import {
  buildHomeJsonLd,
  buildPricingJsonLd,
  buildServicesJsonLd,
  serializeJsonLd,
} from "../lib/marketing/structured-data.js";
import { SERVICE_OFFERS } from "../lib/services/offers.js";
import { getPrice } from "../lib/billing/pricing.js";

const originalFetch = globalThis.fetch;
const ENV_KEYS = [
  "SITE_URL",
  "LEADS_WEBHOOK_URL",
  "LEADS_WEBHOOK_TOKEN",
  "POSTGRES_URL",
  "POSTGRES_URL_NON_POOLING",
  "DATABASE_URL",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "LEGAL_ENTITY_NAME",
  "LEGAL_ENTITY_ADDRESS",
  "LEGAL_CONTACT_EMAIL",
  "LEGAL_PUBLICATION_DIRECTOR",
  "LEGAL_HOST_NAME",
  "LEGAL_HOST_ADDRESS",
  "BILLING_ENABLED",
];

function resetEnv() {
  for (const key of ENV_KEYS) delete process.env[key];
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  resetEnv();
});

test("robots explicitly allows public & legal routes, blocks /api/ and links sitemap via SITE_URL", () => {
  process.env.SITE_URL = "https://boalem.example.com";
  const value = robots();
  assert.equal(value.sitemap, "https://boalem.example.com/sitemap.xml");
  assert.equal(value.host, "https://boalem.example.com");
  const rule = value.rules[0];
  assert.equal(rule.userAgent, "*");
  for (const route of [
    "/",
    "/services",
    "/mentions-legales",
    "/cgv",
    "/confidentialite",
    "/contact",
  ]) {
    assert.ok(rule.allow.includes(route), `robots allow missing ${route}`);
  }
  assert.deepEqual(rule.disallow, ["/api/"]);
});

test("sitemap exposes canonical public routes under SITE_URL and never /api/", () => {
  process.env.SITE_URL = "https://boalem.example.com";
  const entries = sitemap();
  const urls = entries.map((entry) => entry.url);
  assert.ok(urls.includes("https://boalem.example.com/"));
  assert.ok(urls.includes("https://boalem.example.com/services"));
  assert.ok(urls.includes("https://boalem.example.com/pricing"));
  assert.ok(
    urls.every((url) => url.startsWith("https://boalem.example.com/")),
    "all sitemap URLs must use SITE_URL origin",
  );
  assert.equal(
    urls.some((url) => url.includes("/api/")),
    false,
    "sitemap must never list API routes",
  );
});

test("home JSON-LD exposes factual BOALEM AI SoftwareApplication with zero fake ratings or reviews", () => {
  const jsonLd = buildHomeJsonLd({ siteUrl: "https://boalem.example.com" });
  const serialized = serializeJsonLd(jsonLd);
  const appNode = jsonLd["@graph"].find(
    (node) => node["@type"] === "SoftwareApplication",
  );
  assert.ok(appNode, "SoftwareApplication node missing");
  assert.equal(appNode.name, "BOALEM AI");
  assert.equal(appNode.alternateName, "DAHKA IA");
  assert.equal(appNode.operatingSystem, "Web");
  assert.ok(appNode.inLanguage.includes("fr-FR"));
  assert.ok(appNode.inLanguage.includes("ar"));
  assert.ok(appNode.inLanguage.includes("ar-DZ"));
  assert.equal("aggregateRating" in appNode, false);
  assert.equal("review" in appNode, false);
  assert.doesNotMatch(
    serialized,
    /aggregateRating|ratingValue|reviewCount|"review"/i,
    "home JSON-LD must never include invented ratings or reviews",
  );
});

test("pricing JSON-LD exposes a Product with real EUR monthly/yearly Offers and no fake ratings", () => {
  const monthly = { amount: getPrice("pro", "monthly", "eur"), chargeCurrency: "eur" };
  const yearly = { amount: getPrice("pro", "yearly", "eur"), chargeCurrency: "eur" };
  const jsonLd = buildPricingJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "fr",
    messages: { pageTitle: "Tarifs", subtitle: "Choisissez votre offre" },
    monthly,
    yearly,
  });
  const serialized = serializeJsonLd(jsonLd);
  const product = jsonLd["@graph"].find((n) => n["@type"] === "Product");
  assert.ok(product, "Product node missing");
  assert.equal(product.url, "https://boalem.example.com/pricing#pro");
  assert.equal(product.offers.length, 2);
  const [m, y] = product.offers;
  assert.equal(m.priceCurrency, "EUR");
  assert.equal(y.priceCurrency, "EUR");
  assert.equal(m.price, (getPrice("pro", "monthly", "eur") / 100).toFixed(2));
  assert.equal(y.price, (getPrice("pro", "yearly", "eur") / 100).toFixed(2));
  assert.equal(m.priceSpecification.billingDuration, "P1M");
  assert.equal(y.priceSpecification.billingDuration, "P1Y");
  assert.equal(m.availability, "https://schema.org/InStock");
  assert.equal("aggregateRating" in product, false);
  assert.doesNotMatch(
    serialized,
    /aggregateRating|ratingValue|reviewCount|"review"/i,
    "pricing JSON-LD must never include invented ratings or reviews",
  );
  const types = jsonLd["@graph"].map((n) => n["@type"]);
  assert.ok(types.includes("WebPage"));
  assert.ok(types.includes("BreadcrumbList"));
});

test("pricing JSON-LD keeps three-decimal currencies at their real amount", () => {
  const monthly = { amount: getPrice("pro", "monthly", "kwd"), chargeCurrency: "KWD" };
  const yearly = { amount: getPrice("pro", "yearly", "kwd"), chargeCurrency: "KWD" };
  const jsonLd = buildPricingJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "ar",
    messages: { pageTitle: "الأسعار", subtitle: "اختر خطتك" },
    monthly,
    yearly,
  });
  const product = jsonLd["@graph"].find((n) => n["@type"] === "Product");
  const [m, y] = product.offers;
  assert.equal(m.priceCurrency, "KWD");
  assert.equal(m.price, (getPrice("pro", "monthly", "kwd") / 1000).toFixed(3));
  assert.equal(y.price, (getPrice("pro", "yearly", "kwd") / 1000).toFixed(3));
  assert.equal(m.price, "3.500");
  assert.equal(y.price, "35.000");
});

test("pricing JSON-LD omits Product when no valid price is resolved (fail-closed, no fake price)", () => {
  const jsonLd = buildPricingJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "fr",
    monthly: { amount: 0, chargeCurrency: "eur" },
    yearly: {},
  });
  const product = jsonLd["@graph"].find((n) => n["@type"] === "Product");
  assert.equal(product, undefined);
  assert.deepEqual(
    jsonLd["@graph"].map((n) => n["@type"]),
    ["WebPage", "BreadcrumbList"],
  );
});

test("services JSON-LD exposes ProfessionalService + multi-currency EUR/USD/DZD OfferCatalog with zero fake ratings", () => {
  const jsonLd = buildServicesJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "fr",
  });
  const serialized = serializeJsonLd(jsonLd);
  const types = jsonLd["@graph"].map((node) => node["@type"]);
  assert.deepEqual(types, ["WebPage", "ProfessionalService", "BreadcrumbList"]);

  const serviceNode = jsonLd["@graph"].find(
    (node) => node["@type"] === "ProfessionalService",
  );
  assert.equal(serviceNode.url, "https://boalem.example.com/services");
  assert.equal(serviceNode.hasOfferCatalog["@type"], "OfferCatalog");

  const items = serviceNode.hasOfferCatalog.itemListElement;
  assert.equal(items.length, SERVICE_OFFERS.length);

  for (let i = 0; i < SERVICE_OFFERS.length; i += 1) {
    const offer = SERVICE_OFFERS[i];
    const item = items[i];
    assert.equal(item["@type"], "Offer");
    assert.equal(item.itemOffered["@type"], "Service");
    assert.ok(item.itemOffered.name.length > 0);
    const currencies = item.priceSpecification.map((p) => p.priceCurrency);
    assert.deepEqual(currencies, ["EUR", "USD", "DZD"]);

    const eurSpec = item.priceSpecification.find(
      (p) => p.priceCurrency === "EUR",
    );
    const usdSpec = item.priceSpecification.find(
      (p) => p.priceCurrency === "USD",
    );
    const dzdSpec = item.priceSpecification.find(
      (p) => p.priceCurrency === "DZD",
    );
    assert.equal(eurSpec.price, (offer.referencePrices.EUR / 100).toFixed(2));
    assert.equal(usdSpec.price, (offer.referencePrices.USD / 100).toFixed(2));
    assert.equal(dzdSpec.price, (offer.referencePrices.DZD / 100).toFixed(2));

    if (offer.cadence === "monthly") {
      assert.equal(eurSpec.billingDuration, "P1M");
      assert.equal(eurSpec.unitCode, "MON");
    } else {
      assert.equal(eurSpec.billingDuration, undefined);
    }
  }

  assert.doesNotMatch(
    serialized,
    /aggregateRating|ratingValue|reviewCount|"review"/i,
    "services JSON-LD must never include invented ratings or reviews",
  );
});

test("/api/health reports boolean-only capabilities and never leaks secrets or URLs", async () => {
  const secretWebhookUrl = "https://intake.secret-host.example/hook/private-id";
  const secretWebhookToken = "tok_super_secret_do_not_leak_1234567890";
  const secretDbUrl = "postgresql://user:super_secret_db_pwd@db.example.com:5432/prod";
  const secretSupabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.secret_payload";

  process.env.LEADS_WEBHOOK_URL = secretWebhookUrl;
  process.env.LEADS_WEBHOOK_TOKEN = secretWebhookToken;
  process.env.POSTGRES_URL = secretDbUrl;
  process.env.SUPABASE_URL = "https://demo-proj.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = secretSupabaseKey;
  process.env.LEGAL_ENTITY_NAME = "DAHKA";
  process.env.LEGAL_ENTITY_ADDRESS = "1 rue Example, France";
  process.env.LEGAL_CONTACT_EMAIL = "contact@example.com";
  process.env.LEGAL_PUBLICATION_DIRECTOR = "Dir Example";
  process.env.LEGAL_HOST_NAME = "Vercel Inc.";
  process.env.LEGAL_HOST_ADDRESS = "Covina, CA";
  process.env.BILLING_ENABLED = "false";

  globalThis.fetch = async () =>
    Response.json({
      status: "ok",
      aiBinding: "configured",
      chatLimiter: "configured",
      inference: "ok",
      model: "test-model",
      version: "1.0.0",
    });

  const response = await getHealth();
  const rawBody = await response.text();
  const data = JSON.parse(rawBody);

  assert.equal(response.status, 200);
  assert.deepEqual(data.capabilities, {
    leadsWebhookConfigured: true,
    leadsDatabaseConfigured: true,
    legalConfigured: true,
    billingEnabled: false,
  });

  for (const [key, value] of Object.entries(data.capabilities)) {
    assert.equal(
      typeof value,
      "boolean",
      `capabilities.${key} must strictly be a boolean`,
    );
  }

  for (const sensitive of [
    secretWebhookUrl,
    secretWebhookToken,
    secretDbUrl,
    "super_secret_db_pwd",
    secretSupabaseKey,
    "demo-proj.supabase.co",
    "contact@example.com",
  ]) {
    assert.equal(
      rawBody.includes(sensitive),
      false,
      `/api/health must never expose ${sensitive}`,
    );
  }
});

test("/api/health capabilities reflect unconfigured defaults cleanly", async () => {
  resetEnv();
  globalThis.fetch = async () =>
    Response.json({
      status: "ok",
      aiBinding: "configured",
      chatLimiter: "configured",
    });

  const response = await getHealth();
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(data.capabilities, {
    leadsWebhookConfigured: false,
    leadsDatabaseConfigured: false,
    legalConfigured: false,
    billingEnabled: false,
  });
});

test("next.config.mjs defines core HTTP security headers", async () => {
  const entries = await nextConfig.headers();
  assert.ok(Array.isArray(entries) && entries.length >= 1);
  const byKey = Object.fromEntries(
    entries[0].headers.map((h) => [h.key.toLowerCase(), h.value]),
  );
  assert.equal(byKey["x-content-type-options"], "nosniff");
  assert.equal(byKey["x-frame-options"], "DENY");
  assert.equal(byKey["referrer-policy"], "strict-origin-when-cross-origin");
  assert.equal(byKey["x-dns-prefetch-control"], "off");
  assert.ok(byKey["permissions-policy"].includes("camera=()"));
  // BOALEM dicte ses messages : le micro est ouvert à notre seule origine,
  // jamais à tout le monde.
  assert.match(byKey["permissions-policy"], /microphone=\(self\)/);
  assert.doesNotMatch(byKey["permissions-policy"], /microphone=\*/);
  assert.ok(byKey["permissions-policy"].includes("geolocation=()"));
  assert.equal(nextConfig.poweredByHeader, false);
});
