import assert from "node:assert/strict";
import test from "node:test";
import { buildAppJsonLd, buildAppsJsonLd } from "../lib/apps/jsonld.js";
import { listApps } from "../lib/apps/registry.js";

const SITE = "https://dahka.test";

test("the apps hub publishes a collection, an item list and a breadcrumb", () => {
  const jsonLd = buildAppsJsonLd({ siteUrl: SITE, locale: "fr" });
  const types = jsonLd["@graph"].map((node) => node["@type"]);
  assert.deepEqual(types, ["CollectionPage", "ItemList", "BreadcrumbList"]);
  const list = jsonLd["@graph"][1];
  assert.equal(list.numberOfItems, listApps().length);
  assert.equal(list.itemListElement[0].url, `${SITE}/apps/${listApps()[0].slug}`);
});

test("every app page describes itself as a free web application", () => {
  for (const app of listApps()) {
    const jsonLd = buildAppJsonLd({ slug: app.slug, siteUrl: SITE, locale: "en" });
    const software = jsonLd["@graph"].find((node) => node["@type"] === "SoftwareApplication");
    assert.equal(software.url, `${SITE}/apps/${app.slug}`);
    assert.equal(software.isAccessibleForFree, true);
    assert.equal(software.offers.price, "0");
    assert.equal(software.operatingSystem, "Web");
    assert.equal(software.inLanguage, "en");
    const breadcrumb = jsonLd["@graph"].find((node) => node["@type"] === "BreadcrumbList");
    assert.deepEqual(
      breadcrumb.itemListElement.map((item) => item.position),
      [1, 2, 3],
    );
  }
});

test("no invented rating, review or aggregate score is published", () => {
  const payload = JSON.stringify([
    buildAppsJsonLd({ siteUrl: SITE }),
    ...listApps().map((app) => buildAppJsonLd({ slug: app.slug, siteUrl: SITE })),
  ]);
  assert.doesNotMatch(payload, /aggregateRating|"review"|ratingValue/);
});

test("an unknown slug fails loudly instead of publishing a broken entity", () => {
  assert.throws(() => buildAppJsonLd({ slug: "inconnu", siteUrl: SITE }), /unknown app/);
});
