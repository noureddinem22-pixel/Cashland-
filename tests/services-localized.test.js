import { test } from "node:test";
import assert from "node:assert/strict";
import { getMessages } from "../lib/i18n/messages.js";
import { getTranslatedCluster } from "../lib/i18n/translated-routes.js";
import { SERVICE_OFFER_IDS } from "../lib/services/offers.js";
import { SERVICE_QUOTE_TIMELINES } from "../lib/services/quote-summary.js";
import {
  SERVICES_COPY_BY_LOCALE,
  SERVICES_COPY_ES,
  SERVICES_COPY_PT,
  servicesCopyFor,
} from "../lib/services/copy-es-pt.js";
import {
  SERVICES_PATH_BY_LOCALE,
  buildLocalizedServicesJsonLd,
  servicesPageMetadata,
} from "../lib/services/localized-page.js";

function keyPaths(value, prefix = "") {
  if (Array.isArray(value)) {
    if (value.every((item) => typeof item === "string")) return [prefix];
    return value.flatMap((item, index) => keyPaths(item, `${prefix}[${index}]`));
  }
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.keys(value).flatMap((key) =>
    keyPaths(value[key], prefix ? `${prefix}.${key}` : key),
  );
}

test("Spanish and Portuguese services copy match the French key set", () => {
  const reference = keyPaths(getMessages("fr").services).sort();
  for (const locale of ["es", "pt"]) {
    assert.deepEqual(keyPaths(SERVICES_COPY_BY_LOCALE[locale]).sort(), reference);
  }
});

test("every offer is named and described in both locales", () => {
  for (const copy of [SERVICES_COPY_ES, SERVICES_COPY_PT]) {
    for (const id of SERVICE_OFFER_IDS) {
      assert.ok(copy.offers[id]?.name, `missing name for ${id}`);
      assert.ok(copy.offers[id]?.detail, `missing detail for ${id}`);
    }
    for (const timeline of SERVICE_QUOTE_TIMELINES) {
      assert.ok(copy.lead.timelines[timeline], `missing timeline ${timeline}`);
    }
  }
});

test("the copy claims no reply language the model cannot serve", () => {
  // The chat still answers in French, Darija and the visitor's own language, but
  // nothing here promises an English or Spanish interface.
  for (const copy of [SERVICES_COPY_ES, SERVICES_COPY_PT]) {
    assert.ok(!/interfaz en inglés|interface em inglês/i.test(copy.intro));
  }
  assert.equal(servicesCopyFor("fr"), null);
  assert.equal(servicesCopyFor("en"), null);
});

test("the services cluster is registered for Spanish and Portuguese", () => {
  assert.deepEqual(getTranslatedCluster("/services"), {
    fr: "/services",
    es: "/es/servicios",
    pt: "/pt/servicos",
  });
  assert.deepEqual(SERVICES_PATH_BY_LOCALE, {
    es: "/es/servicios",
    pt: "/pt/servicos",
  });
});

test("metadata stays self-canonical and declares only served languages", () => {
  const meta = servicesPageMetadata({
    locale: "es",
    copy: SERVICES_COPY_ES,
    path: "/es/servicios",
  });
  assert.equal(meta.alternates.canonical, "/es/servicios");
  assert.deepEqual(Object.keys(meta.alternates.languages).sort(), [
    "es",
    "fr",
    "pt",
    "x-default",
  ]);
  assert.equal(meta.alternates.languages.es, "/es/servicios");
  assert.equal(meta.robots.index, true);
  assert.equal(meta.title, SERVICES_COPY_ES.metaTitle);
});

test("structured data points at the page that renders it", () => {
  const jsonLd = buildLocalizedServicesJsonLd({
    locale: "pt",
    copy: SERVICES_COPY_PT,
  });
  const page = jsonLd["@graph"].find((node) => node["@type"] === "WebPage");
  assert.match(page.url, /\/pt\/servicos$/);
  assert.equal(page.inLanguage, "pt");
  const service = jsonLd["@graph"].find(
    (node) => node["@type"] === "ProfessionalService",
  );
  assert.ok(service.availableLanguage.includes("pt"));
  const catalog = service.hasOfferCatalog.itemListElement;
  assert.equal(catalog.length, SERVICE_OFFER_IDS.length);
  const guardian = catalog.find((offer) => offer.url.includes("commerce-guardian"));
  assert.ok(guardian.priceSpecification.length > 0);
});
