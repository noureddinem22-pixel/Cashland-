import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

import { getSiteVerification } from "../lib/seo/verification.js";
import { buildGuideArticleJsonLd } from "../lib/guides/structured-data.js";
import { ANALYTICS_EVENTS, sanitizeEvent, sanitizePath } from "../lib/analytics.js";
import { getMessages } from "../lib/i18n/messages.js";
import { GUIDE_ARTICLES } from "../lib/guides/articles.js";

const SITE_URL = "https://boalem.example.com";
const ARTICLE = GUIDE_ARTICLES[0];

test("Search Console verification is emitted only for a plausible token", () => {
  assert.deepEqual(getSiteVerification({}), {});
  assert.deepEqual(getSiteVerification({ GOOGLE_SITE_VERIFICATION: "" }), {});
  assert.deepEqual(getSiteVerification({ GOOGLE_SITE_VERIFICATION: "trop-court" }), {});
  assert.deepEqual(getSiteVerification({ GOOGLE_SITE_VERIFICATION: "abc def" }), {});

  const token = "A".repeat(43);
  assert.deepEqual(getSiteVerification({ GOOGLE_SITE_VERIFICATION: token }), {
    google: token,
  });
  assert.deepEqual(getSiteVerification({ GOOGLE_SITE_VERIFICATION: `  ${token}  ` }), {
    google: token,
  });
});

test("guide articles publish an absolute Article with image and no invented dates", () => {
  const jsonLd = buildGuideArticleJsonLd({
    article: ARTICLE,
    locale: "fr",
    path: `/guides/${ARTICLE.slug}`,
    siteUrl: SITE_URL,
  });

  assert.equal(jsonLd["@type"], "Article");
  assert.equal(jsonLd.headline, ARTICLE.title);
  assert.equal(jsonLd.inLanguage, "fr-FR");
  assert.equal(jsonLd.url, `${SITE_URL}/guides/${ARTICLE.slug}`);
  assert.deepEqual(jsonLd.mainEntityOfPage, {
    "@type": "WebPage",
    "@id": jsonLd.url,
  });
  assert.equal(jsonLd.image, `${SITE_URL}/opengraph-image`);
  assert.equal(jsonLd.author.url, SITE_URL);
  assert.equal(jsonLd.publisher.name, "DAHKA IA");
  assert.equal("datePublished" in jsonLd, false);
  assert.equal("aggregateRating" in jsonLd, false);
  assert.ok(existsSync(new URL("../app/opengraph-image.js", import.meta.url)));
});

test("guide article language follows the route locale", () => {
  const forLocale = (locale, path) =>
    buildGuideArticleJsonLd({ article: ARTICLE, locale, path, siteUrl: SITE_URL });

  assert.equal(forLocale("en", "/en/guides/x").inLanguage, "en-GB");
  assert.equal(forLocale("es", "/es/guides/x").inLanguage, "es-ES");
  assert.equal(forLocale("de", "/guides/x").inLanguage, "fr-FR");
  assert.equal(forLocale("en", "/en/guides/x").url, `${SITE_URL}/en/guides/x`);
});

test("real Core Web Vitals are allowlisted and stripped of personal props", () => {
  assert.ok(ANALYTICS_EVENTS.has("web_vitals"));

  const event = sanitizeEvent("web_vitals", {
    metric: "lcp",
    value: 0.123,
    rating: "good",
    email: "buyer@example.test",
  });
  assert.deepEqual(event, {
    name: "web_vitals",
    props: { metric: "lcp", value: 0.123, rating: "good" },
  });

  assert.equal(sanitizeEvent("not_an_event", {}), null);
  assert.equal(sanitizePath("/pricing"), "/pricing");
  assert.equal(sanitizePath("//evil.example.com"), "");
  assert.equal(sanitizePath("https://evil.example.com"), "");
});

test("every UI locale exposes the 404 copy", () => {
  for (const locale of ["fr", "en", "ar", "dz"]) {
    const copy = getMessages(locale).notFound;
    for (const key of ["title", "body", "home", "tools", "pricing"]) {
      assert.equal(
        typeof copy?.[key] === "string" && copy[key].trim().length > 0,
        true,
        `${locale}.notFound.${key} is missing`,
      );
    }
  }
});

test("a 404 page offers a way back to a live page", () => {
  const source = readFileSync(new URL("../app/not-found.js", import.meta.url), "utf8");
  assert.match(source, /messages\.notFound\.title/);
  assert.match(source, /href="\/"/);
  assert.match(source, /href="\/outils"/);
  assert.match(source, /href="\/pricing"/);
});

test("the root layout wires verification and field Core Web Vitals", () => {
  const source = readFileSync(new URL("../app/layout.js", import.meta.url), "utf8");
  assert.match(source, /verification:\s*getSiteVerification\(\)/);
  assert.match(source, /<WebVitalsReporter \/>/);

  const reporter = readFileSync(new URL("../app/web-vitals.js", import.meta.url), "utf8");
  assert.match(reporter, /useReportWebVitals/);
  assert.match(reporter, /trackEvent\("web_vitals"/);
});
