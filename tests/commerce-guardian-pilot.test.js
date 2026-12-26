import test from "node:test";
import assert from "node:assert/strict";
import { getMessages } from "../lib/i18n/messages.js";
import { SUPPORTED_LOCALES } from "../lib/i18n/locales.js";
import { normalizeLead } from "../lib/leads.js";
import {
  buildServicesJsonLd,
  serializeJsonLd,
} from "../lib/marketing/structured-data.js";
import {
  getServiceOffer,
  resolveServiceOfferId,
  SERVICE_OFFER_IDS,
  SERVICE_OFFERS,
} from "../lib/services/offers.js";
import {
  buildServiceQuoteSummary,
  validateServiceQuoteInput,
} from "../lib/services/quote-summary.js";

const MOROCCAN_LEXICON = /(دابا|زوين|مزيان|كيداير|واخا|شنو|ديال)/;

test("DAHKA Commerce Guardian pilot offer is registered with 149 EUR / USD / DZD and 5000-reference scope", () => {
  assert.ok(SERVICE_OFFER_IDS.includes("commerce-guardian"));
  const offer = getServiceOffer("commerce-guardian");
  assert.ok(offer);
  assert.equal(offer.amount, 14900);
  assert.equal(offer.cadence, "one-off");
  assert.equal(offer.maxReferenceCount, 5000);
  assert.deepEqual(offer.referencePrices, {
    EUR: 14900,
    USD: 16100,
    DZD: 2100000,
  });

  assert.equal(resolveServiceOfferId("commerce-guardian"), "commerce-guardian");
  assert.equal(resolveServiceOfferId("audit"), "commerce-guardian");
  assert.equal(resolveServiceOfferId("AUDIT"), "commerce-guardian");
  assert.equal(resolveServiceOfferId("guardian"), "commerce-guardian");
  assert.equal(resolveServiceOfferId("diagnostic"), "diagnostic");
  assert.equal(resolveServiceOfferId("unknown-offer"), "");
});

test("Commerce Guardian pilot copy is factual across FR, EN, AR RTL and Algerian Darija with zero Moroccanisms", () => {
  for (const locale of SUPPORTED_LOCALES) {
    const messages = getMessages(locale);
    const offerCopy = messages.services.offers["commerce-guardian"];
    const pilot = messages.services.guardianPilot;

    assert.ok(offerCopy?.name.includes("Commerce Guardian"), `${locale}.name`);
    assert.match(offerCopy.detail, /5[\s,]000/, `${locale}.detail 5000 references`);
    assert.doesNotMatch(offerCopy.detail, /50 SKU|50 منتج/, `${locale}.detail no legacy 50 SKU`);
    assert.ok(pilot?.eyebrow.length > 0, `${locale}.pilot.eyebrow`);
    assert.match(pilot.title, /149/, `${locale}.pilot.title 149`);
    assert.ok(Array.isArray(pilot.bullets) && pilot.bullets.length >= 4, `${locale}.pilot.bullets`);
    assert.ok(pilot.cta.length > 0, `${locale}.pilot.cta`);

    const combined = [
      offerCopy.name,
      offerCopy.detail,
      pilot.eyebrow,
      pilot.title,
      pilot.detail,
      pilot.cta,
      ...pilot.bullets,
    ].join(" ");
    assert.doesNotMatch(
      combined,
      /buy\.stripe\.com|garanti[es]?\s+de\s+ventes|guaranteed\s+revenue/i,
      `${locale} must remain factual and fail-closed`,
    );
    if (locale === "dz") {
      assert.doesNotMatch(
        combined,
        MOROCCAN_LEXICON,
        "Algerian Darija copy must not use Moroccan lexicon",
      );
    }
  }
});

test("Services JSON-LD OfferCatalog exposes DAHKA Commerce Guardian with EUR/USD/DZD prices and zero fake ratings", () => {
  for (const locale of SUPPORTED_LOCALES) {
    const jsonLd = buildServicesJsonLd({
      siteUrl: "https://dahka-chatbot-repaired.vercel.app",
      locale,
      offers: SERVICE_OFFERS,
    });
    const serviceNode = jsonLd["@graph"].find(
      (node) => node["@type"] === "ProfessionalService",
    );
    const guardianItem = serviceNode.hasOfferCatalog.itemListElement.find(
      (item) =>
        item.url ===
        "https://dahka-chatbot-repaired.vercel.app/services?offer=commerce-guardian#devis",
    );
    assert.ok(guardianItem, `${locale} JSON-LD must include commerce-guardian`);
    assert.match(guardianItem.itemOffered.name, /Commerce Guardian/);

    const byCurrency = Object.fromEntries(
      guardianItem.priceSpecification.map((p) => [p.priceCurrency, p.price]),
    );
    assert.deepEqual(byCurrency, {
      EUR: "149.00",
      USD: "161.00",
      DZD: "21000.00",
    });

    const serialized = serializeJsonLd(jsonLd);
    assert.doesNotMatch(
      serialized,
      /aggregateRating|ratingValue|reviewCount|"review"/i,
    );
  }
});

test("Quote form validation and /api/leads normalization accept commerce-guardian and ?offer=audit alias", () => {
  for (const inputOffer of ["commerce-guardian", "audit"]) {
    for (const currency of ["eur", "usd", "dzd"]) {
      const quote = validateServiceQuoteInput({
        name: "Yacine Khelifi",
        email: "yacine@example.com",
        company: "Boutique Pilote",
        offer: inputOffer,
        currency,
        timeline: "urgent",
        message: "Souhaite un essai 5 SKU puis le diagnostic pilote 149 EUR sur deux exports CSV.",
        consent: true,
      });
      assert.equal(quote.ok, true, `${inputOffer}/${currency}`);
      assert.equal(quote.values.offer, "commerce-guardian");

      const lead = normalizeLead({
        plan: "service",
        offer: inputOffer,
        currency,
        timeline: "urgent",
        name: "Yacine Khelifi",
        email: "yacine@example.com",
        company: "Boutique Pilote",
        message: "Souhaite un essai 5 SKU puis le diagnostic pilote 149 EUR sur deux exports CSV.",
        consent: true,
      });
      assert.equal(lead.ok, true, `lead ${inputOffer}/${currency}`);
      assert.equal(lead.lead.offer, "commerce-guardian");
    }
  }

  const summary = buildServiceQuoteSummary({
    offerName: getMessages("fr").services.offers["commerce-guardian"].name,
    offerPrice: "149 €",
    cadence: "forfait",
    currency: "eur",
    name: "Yacine Khelifi",
    email: "yacine@example.com",
    message: "Essai 5 SKU sur deux fichiers CSV anonymisés.",
    locale: "fr",
  });
  assert.match(summary.subject, /Commerce Guardian/);
  assert.match(summary.body, /149 €/);
});
