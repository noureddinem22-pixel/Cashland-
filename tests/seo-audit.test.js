import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";
import {
  auditIndexability,
  auditJsonLd,
  auditLastModified,
  auditOrganization,
  auditRobots,
  auditSitemap,
  listRoutePatterns,
  matchRoutePattern,
  routePatternFromFile,
} from "../lib/seo/audit.js";
import { buildSeoReport } from "../lib/seo/report.js";
import { resolveSitemapLastModified } from "../lib/seo/sitemap.js";
import {
  buildOrganizationNode,
  resolveOrganizationContactEmail,
  resolveOrganizationSameAs,
} from "../lib/seo/organization.js";
import { buildHomeJsonLd } from "../lib/marketing/structured-data.js";
import nextConfig from "../next.config.mjs";

const ENV_KEYS = [
  "SITE_URL",
  "BILLING_SITE_URL",
  "SITEMAP_LAST_MODIFIED",
  "LEGAL_CONTACT_EMAIL",
  "SEO_SAME_AS",
  "LEGAL_ENTITY_NAME",
  "LEGAL_ENTITY_ADDRESS",
  "LEGAL_VAT",
  "LEGAL_SIRET",
  "BILLING_SALES_EMAIL",
  "CLIC_DINO_FEED_URL",
  "LEGAL_ENTITY_NAME",
  "LEGAL_ENTITY_ADDRESS",
  "LEGAL_PUBLICATION_DIRECTOR",
  "LEGAL_HOST_NAME",
  "LEGAL_HOST_ADDRESS",
];

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
}

afterEach(reset);

test("route patterns drop route groups and wildcard dynamic segments", () => {
  assert.equal(routePatternFromFile("(marketing)/assistant-darija/page.js"), "/assistant-darija");
  assert.equal(routePatternFromFile("page.js"), "/");
  assert.equal(routePatternFromFile("apps/[slug]/page.js"), "/apps/*");
  assert.equal(routePatternFromFile("app/es/guides/page.js"), "/app/es/guides");
  assert.equal(routePatternFromFile("lib/site.js"), null);
  assert.equal(matchRoutePattern("/apps/*", "/apps/aura"), true);
  assert.equal(matchRoutePattern("/apps/*", "/apps"), false);
  assert.deepEqual(listRoutePatterns(["page.js", "tva/page.js"]), ["/", "/tva"]);
});

test("sitemap audit catches every way a sitemap breaks Google's rules", () => {
  const patterns = ["/", "/pricing", "/apps/*"];
  const problems = auditSitemap(
    [
      { url: "http://dahka.test/pricing", priority: 0.9, changeFrequency: "weekly" },
      { url: "https://dahka.test/pricing", priority: 1.4, changeFrequency: "often" },
      { url: "https://dahka.test/pricing", priority: 0.5, changeFrequency: "daily" },
      { url: "https://dahka.test/api/health", priority: 0.5, changeFrequency: "daily" },
      { url: "https://dahka.test/ghost-page", priority: 0.5, changeFrequency: "daily" },
      {
        url: "https://dahka.test/",
        priority: 1,
        changeFrequency: "weekly",
        alternates: { languages: { fr: "/", en: "/en" } },
      },
      { url: "https://other.test/pricing", priority: 0.5, changeFrequency: "daily" },
    ],
    { patterns, siteUrl: "https://dahka.test" },
  );
  const codes = new Set(problems.map((problem) => problem.code));
  for (const code of [
    "SITEMAP_NOT_HTTPS",
    "SITEMAP_INVALID_PRIORITY",
    "SITEMAP_INVALID_CHANGE_FREQUENCY",
    "SITEMAP_DUPLICATE_URL",
    "SITEMAP_API_INCLUDED",
    "SITEMAP_MISSING_PAGE",
    "SITEMAP_MISSING_X_DEFAULT",
    "SITEMAP_RELATIVE_HREFLANG",
    "SITEMAP_FOREIGN_ORIGIN",
  ]) {
    assert.ok(codes.has(code), `missing ${code}`);
  }
});

test("a clean sitemap produces no problem", () => {
  const problems = auditSitemap(
    [
      {
        url: "https://dahka.test/pricing",
        priority: 0.9,
        changeFrequency: "weekly",
        alternates: {
          languages: {
            fr: "https://dahka.test/pricing",
            en: "https://dahka.test/en/pricing",
            "x-default": "https://dahka.test/pricing",
          },
        },
      },
    ],
    { patterns: ["/pricing"], siteUrl: "https://dahka.test" },
  );
  assert.deepEqual(problems, []);
});

test("lastmod stamped from the clock is detected as unstable and dropped when unset", async () => {
  reset();
  process.env.SITE_URL = "https://dahka.test";
  const first = sitemap();
  await new Promise((resolve) => setTimeout(resolve, 5));
  const second = sitemap();
  assert.equal("lastModified" in first[0], false, "no honest date means no lastmod");
  assert.deepEqual(auditLastModified(first, { secondEntries: second }), []);

  const now = Date.now();
  const unstable = auditLastModified(
    [{ url: "https://dahka.test/", lastModified: new Date(now) }],
    { secondEntries: [{ url: "https://dahka.test/", lastModified: new Date(now + 50) }] },
  );
  assert.deepEqual(
    unstable.map((problem) => problem.code),
    ["SITEMAP_UNSTABLE_LAST_MODIFIED"],
  );

  const inconsistent = auditLastModified([
    { url: "https://dahka.test/", lastModified: new Date(now) },
    { url: "https://dahka.test/tva", lastModified: new Date(now + 1000) },
  ]);
  assert.deepEqual(
    inconsistent.map((problem) => problem.code),
    ["SITEMAP_INCONSISTENT_LAST_MODIFIED"],
  );

  const future = auditLastModified([
    { url: "https://dahka.test/", lastModified: new Date(Date.now() + 86_400_000) },
  ]);
  assert.deepEqual(future.map((problem) => problem.code), ["SITEMAP_FUTURE_LAST_MODIFIED"]);
});

test("configured lastmod is applied to every URL and rejects junk", () => {
  reset();
  process.env.SITEMAP_LAST_MODIFIED = "2026-12-01T00:00:00.000Z";
  const entries = sitemap();
  assert.equal(entries[0].lastModified.toISOString(), "2026-12-01T00:00:00.000Z");
  assert.deepEqual(auditLastModified(entries, { secondEntries: sitemap() }), []);

  process.env.SITEMAP_LAST_MODIFIED = "pas une date";
  assert.equal(resolveSitemapLastModified(), null);
  assert.equal("lastModified" in sitemap()[0], false);
});

test("robots audit demands a crawlable API exclusion and an absolute sitemap", () => {
  reset();
  process.env.SITE_URL = "https://dahka.test";
  assert.deepEqual(auditRobots(robots(), { siteUrl: "https://dahka.test" }), []);

  const problems = auditRobots(
    { rules: [{ userAgent: "*", allow: "/" }], sitemap: "/sitemap.xml" },
    { siteUrl: "https://dahka.test" },
  );
  assert.deepEqual(
    problems.map((problem) => problem.code),
    ["ROBOTS_API_ALLOWED", "ROBOTS_BAD_SITEMAP"],
  );
});

test("JSON-LD audit rejects invalid payloads, relative URLs and invented ratings", () => {
  const problems = auditJsonLd([
    { label: "broken", value: "{not json" },
    { label: "no-context", value: { "@type": "Organization", url: "/" } },
    {
      label: "fake",
      value: {
        "@context": "https://schema.org",
        "@graph": [{ "@type": "Product", aggregateRating: { ratingValue: 5 } }],
      },
    },
  ]);
  const codes = problems.map((problem) => problem.code);
  assert.ok(codes.includes("JSONLD_INVALID_JSON"));
  assert.ok(codes.includes("JSONLD_MISSING_CONTEXT"));
  assert.ok(codes.includes("JSONLD_RELATIVE_URL"));
  assert.ok(codes.includes("JSONLD_FAKE_RATING"));
  assert.deepEqual(
    auditJsonLd([{ label: "ok", value: buildHomeJsonLd({ siteUrl: "https://dahka.test" }) }]),
    [],
  );
});

test("the audit refuses to advertise a noindex page", () => {
  const problems = auditIndexability(
    [{ url: "https://dahka.test/organigramme" }],
    [{ file: "organigramme/page.js", source: "robots: { index: false, follow: false }," }],
  );
  assert.deepEqual(
    problems.map((problem) => problem.code),
    ["SITEMAP_NOINDEX_CONFLICT"],
  );
});

test("organization node always carries the logo and only real contact e-mails", () => {
  const withoutEmail = buildOrganizationNode({ siteUrl: "https://dahka.test" });
  assert.equal(withoutEmail.logo.url, "https://dahka.test/icon.png");
  assert.equal("contactPoint" in withoutEmail, false);

  const withEmail = buildOrganizationNode({
    siteUrl: "https://dahka.test",
    contactEmail: "contact@dahka.test",
  });
  assert.equal(withEmail.contactPoint.email, "contact@dahka.test");
  assert.deepEqual(withEmail.contactPoint.availableLanguage, ["fr", "en", "ar"]);

  const junk = buildOrganizationNode({
    siteUrl: "https://dahka.test",
    contactEmail: "pas-un-email",
  });
  assert.equal("contactPoint" in junk, false);

  assert.equal(resolveOrganizationContactEmail({}), null);
  assert.equal(
    resolveOrganizationContactEmail({ BILLING_SALES_EMAIL: "sales@dahka.test" }),
    "sales@dahka.test",
  );
  assert.equal(
    resolveOrganizationContactEmail({
      LEGAL_CONTACT_EMAIL: "legal@dahka.test",
      BILLING_SALES_EMAIL: "sales@dahka.test",
    }),
    "legal@dahka.test",
    "the legal contact wins over the sales inbox",
  );
});

test("home JSON-LD publishes the organization logo for Google's rich results", () => {
  const jsonLd = buildHomeJsonLd({
    siteUrl: "https://dahka.test",
    contactEmail: "contact@dahka.test",
  });
  const organization = jsonLd["@graph"].find((node) => node["@type"] === "Organization");
  assert.equal(organization["@id"], "https://dahka.test/#organization");
  assert.equal(organization.logo["@type"], "ImageObject");
  assert.equal(organization.logo.width, 512);
  assert.equal(organization.contactPoint.email, "contact@dahka.test");
});

test("the Organization entity carries only verified identity", () => {
  const bare = buildOrganizationNode({ siteUrl: "https://dahka.test" });
  assert.equal(bare.alternateName, "DAHKA");
  assert.deepEqual(bare.knowsLanguage, ["fr", "en", "ar", "ar-DZ"]);
  assert.equal("sameAs" in bare, false, "no invented profile");
  assert.equal("legalName" in bare, false, "no invented company");

  const partial = buildOrganizationNode({
    siteUrl: "https://dahka.test",
    legal: { configured: false, name: "DAHKA SARL", address: "1 rue X" },
  });
  assert.equal("legalName" in partial, false, "half an identity is not published");

  const full = buildOrganizationNode({
    siteUrl: "https://dahka.test",
    sameAs: ["https://www.linkedin.com/company/dahka"],
    legal: {
      configured: true,
      name: "DAHKA SARL",
      address: "1 rue X, 75000 Paris",
      country: "France",
      vat: "FR12345678901",
      siret: "12345678900012",
    },
  });
  assert.equal(full.legalName, "DAHKA SARL");
  assert.equal(full.address.streetAddress, "1 rue X, 75000 Paris");
  assert.equal(full.vatID, "FR12345678901");
  assert.equal(full.taxID, "12345678900012");
  assert.deepEqual(full.sameAs, ["https://www.linkedin.com/company/dahka"]);
});

test("sameAs accepts only https profiles, deduped and capped", () => {
  assert.deepEqual(resolveOrganizationSameAs({}), []);
  assert.deepEqual(
    resolveOrganizationSameAs({
      SEO_SAME_AS:
        "https://www.linkedin.com/company/dahka/, http://insecure.test, pas-une-url, https://x.test/@dahka, https://www.linkedin.com/company/dahka",
    }),
    ["https://www.linkedin.com/company/dahka", "https://x.test/@dahka"],
  );
  const many = Array.from({ length: 15 }, (_, i) => `https://p${i}.test`).join(",");
  assert.equal(resolveOrganizationSameAs({ SEO_SAME_AS: many }).length, 10);
});

test("organization audit catches a missing node, relative logo and bad sameAs", () => {
  assert.deepEqual(
    auditOrganization([{ label: "x", value: { "@graph": [] } }]).map((p) => p.code),
    ["ORG_NODE_MISSING"],
  );
  const problems = auditOrganization([
    {
      label: "x",
      value: {
        "@type": "Organization",
        url: "/relative",
        logo: { url: "/icon.png" },
        sameAs: ["ftp://nope"],
        address: { "@type": "PostalAddress" },
      },
    },
  ]);
  const codes = problems.map((problem) => problem.code);
  for (const code of [
    "ORG_FIELD_MISSING",
    "ORG_URL_RELATIVE",
    "ORG_LOGO_RELATIVE",
    "ORG_SAME_AS_INVALID",
    "ORG_ADDRESS_INCOMPLETE",
  ]) {
    assert.ok(codes.includes(code), `missing ${code}`);
  }
  assert.deepEqual(
    auditOrganization([
      {
        label: "ok",
        value: buildOrganizationNode({
          siteUrl: "https://dahka.test",
          contactEmail: "contact@dahka.test",
          sameAs: ["https://www.linkedin.com/company/dahka"],
        }),
      },
    ]),
    [],
  );
});

test("API answers are also marked noindex at the HTTP level", async () => {
  const entries = await nextConfig.headers();
  const apiRule = entries.find((entry) => entry.source === "/api/(.*)");
  assert.ok(apiRule, "no /api/ header rule");
  const byKey = Object.fromEntries(apiRule.headers.map((h) => [h.key.toLowerCase(), h.value]));
  assert.equal(byKey["x-robots-tag"], "noindex, nofollow");
});

test("the real repository passes the offline SEO audit", () => {
  reset();
  process.env.SITE_URL = "https://dahka.test";
  const report = buildSeoReport({
    root: new URL("..", import.meta.url).pathname,
    entries: sitemap(),
    secondEntries: sitemap(),
    robotsConfig: robots(),
    jsonLdDocuments: [
      { label: "home", value: buildHomeJsonLd({ siteUrl: "https://dahka.test" }) },
    ],
    siteUrl: "https://dahka.test",
  });
  assert.deepEqual(report.problems, []);
  assert.equal(report.ok, true);
  assert.equal(report.checks.length, 7);
  // The 2027-01-01 consolidation removed 78 duplicated journal pages, so the
  // floor only guards against an accidentally empty sitemap.
  assert.ok(report.entries > 80, "the sitemap is not empty");
});
