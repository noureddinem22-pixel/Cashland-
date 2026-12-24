import test from "node:test";
import assert from "node:assert/strict";
import { formatMoney } from "../lib/billing/format.js";
import { SUPPORTED_LOCALES } from "../lib/i18n/locales.js";
import { MESSAGES } from "../lib/i18n/messages.js";
import {
  SERVICE_CURRENCY,
  SERVICE_OFFERS,
  SERVICE_OFFER_IDS,
  getServiceOffer,
} from "../lib/services/offers.js";

test("service offers expose unique ids and positive EUR amounts", () => {
  assert.equal(SERVICE_CURRENCY, "eur");
  assert.equal(new Set(SERVICE_OFFER_IDS).size, SERVICE_OFFERS.length);
  for (const offer of SERVICE_OFFERS) {
    assert.ok(Number.isInteger(offer.amount) && offer.amount > 0, offer.id);
    for (const currency of ["EUR", "USD", "DZD"]) assert.ok(Number.isInteger(offer.referencePrices[currency]) && offer.referencePrices[currency] > 0, `${offer.id}.${currency}`);
    assert.equal(offer.compliance.jurisdiction, "EU/France");
    assert.ok(["one-off", "monthly"].includes(offer.cadence), offer.id);
  }
  assert.equal(getServiceOffer("website").amount, 49000);
  assert.equal(getServiceOffer("missing"), null);
});

test("maintenance is the only recurring service offer", () => {
  const recurring = SERVICE_OFFERS.filter((offer) => offer.cadence === "monthly");
  assert.deepEqual(
    recurring.map((offer) => offer.id),
    ["maintenance"],
  );
});

test("every locale documents every service offer", () => {
  for (const locale of SUPPORTED_LOCALES) {
    const copy = MESSAGES[locale].services;
    assert.ok(copy.title.length > 10, `${locale}.services.title`);
    assert.ok(copy.intro.length > 40, `${locale}.services.intro`);
    assert.ok(copy.notice.length > 40, `${locale}.services.notice`);
    assert.ok(copy.lead.consent.length > 10, `${locale}.services.lead.consent`);
    for (const id of SERVICE_OFFER_IDS) {
      assert.ok(copy.offers[id]?.name, `${locale}.services.offers.${id}.name`);
      assert.ok(
        copy.offers[id]?.detail.length > 20,
        `${locale}.services.offers.${id}.detail`,
      );
    }
  }
});

test("service prices render as EUR, USD and DZD reference amounts", () => {
  assert.match(formatMoney(4900, SERVICE_CURRENCY, "fr-FR"), /49/);
  assert.match(formatMoney(49000, SERVICE_CURRENCY, "en-GB"), /490/);
  assert.match(formatMoney(5300, "usd", "en-US"), /53/);
  assert.match(formatMoney(700000, "dzd", "fr-DZ"), /7/);
});
