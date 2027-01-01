import assert from "node:assert/strict";
import test from "node:test";
import { buildWebPageJsonLd } from "../lib/seo/page-jsonld.js";

const SITE = "https://dahka.test";

test("a page entity names the page, its language and its place in the site", () => {
  const jsonLd = buildWebPageJsonLd({
    path: "/es/precios",
    name: "Precios DAHKA IA",
    description: "Tarifas por moneda.",
    locale: "es",
    siteUrl: SITE,
  });
  const page = jsonLd["@graph"][0];
  assert.equal(page["@type"], "WebPage");
  assert.equal(page["@id"], `${SITE}/es/precios`);
  assert.equal(page.inLanguage, "es");
  assert.equal(page.isPartOf["@id"], `${SITE}/#website`);
});

test("a collection page keeps its own type", () => {
  const jsonLd = buildWebPageJsonLd({
    path: "/guides",
    name: "Guides",
    locale: "fr",
    siteUrl: SITE,
    type: "CollectionPage",
  });
  assert.equal(jsonLd["@graph"][0]["@type"], "CollectionPage");
});

test("a breadcrumb starts at the home page and follows the given trail", () => {
  const jsonLd = buildWebPageJsonLd({
    path: "/es/commerce-guardian",
    name: "Commerce Guardian",
    locale: "es",
    siteUrl: SITE,
    breadcrumb: [{ name: "Apps", path: "/apps" }],
  });
  const breadcrumb = jsonLd["@graph"][1];
  assert.deepEqual(
    breadcrumb.itemListElement.map((item) => [item.position, item.item]),
    [
      [1, `${SITE}/`],
      [2, `${SITE}/apps`],
    ],
  );
});

test("an anonymous page never invents an author, a rating or a price", () => {
  const payload = JSON.stringify(
    buildWebPageJsonLd({ path: "/contact", name: "Contact", siteUrl: SITE }),
  );
  assert.doesNotMatch(payload, /author|aggregateRating|ratingValue|"review"|price/);
});

test("a missing path or name fails loudly", () => {
  assert.throws(() => buildWebPageJsonLd({ name: "x", siteUrl: SITE }), /path and name/);
  assert.throws(() => buildWebPageJsonLd({ path: "/x", siteUrl: SITE }), /path and name/);
});
