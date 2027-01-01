import test from "node:test";
import assert from "node:assert/strict";
import { getTranslatedCluster } from "../lib/i18n/translated-routes.js";
import {
  checkoutErrorMessage,
  invoiceStatusLabel,
  licenseErrorMessage,
  normalizePricingLocale,
  PRICING_MESSAGES,
  pricingContentLocale,
  pricingDirection,
  pricingMessages,
} from "../lib/billing/messages.js";

function keyPaths(value, prefix = "") {
  if (Array.isArray(value) || typeof value !== "object" || value === null) {
    return [prefix];
  }
  return Object.keys(value)
    .flatMap((key) => keyPaths(value[key], prefix ? `${prefix}.${key}` : key))
    .sort();
}

function leaves(value) {
  if (Array.isArray(value)) return value.flatMap((item) => leaves(item));
  if (typeof value === "object" && value !== null) {
    return Object.values(value).flatMap((item) => leaves(item));
  }
  return [value];
}

test("every pricing locale exposes the same keys", () => {
  const reference = keyPaths(PRICING_MESSAGES.fr);
  for (const locale of Object.keys(PRICING_MESSAGES)) {
    assert.deepEqual(
      keyPaths(PRICING_MESSAGES[locale]),
      reference,
      `${locale} does not mirror the French pricing keys`
    );
  }
});

test("no pricing message is empty", () => {
  for (const [locale, messages] of Object.entries(PRICING_MESSAGES)) {
    for (const value of leaves(messages)) {
      assert.equal(typeof value, "string", `${locale} contains a non-string`);
      assert.ok(value.trim().length > 0, `${locale} contains an empty message`);
    }
  }
});

test("pricing messages resolve by base language with a French fallback", () => {
  assert.equal(pricingMessages("en-GB").title, PRICING_MESSAGES.en.title);
  assert.equal(pricingMessages("ar-AE").title, PRICING_MESSAGES.ar.title);
  assert.equal(pricingMessages("de-DE").title, PRICING_MESSAGES.fr.title);
  assert.equal(pricingMessages(undefined).title, PRICING_MESSAGES.fr.title);
});

test("pricing content locale matches the copy that is rendered", () => {
  assert.equal(pricingContentLocale("de-DE"), "fr");
  assert.equal(pricingContentLocale("es-ES"), "es");
  assert.equal(pricingContentLocale("pt-BR"), "pt");
  assert.equal(pricingContentLocale("en-US"), "en");
  assert.equal(pricingContentLocale("ar"), "ar");
});

test("checkout errors map stable codes to localized copy", () => {
  assert.equal(
    checkoutErrorMessage(
      PRICING_MESSAGES.fr.checkout,
      "PRICE_NOT_CONFIGURED"
    ),
    PRICING_MESSAGES.fr.checkout.errors.PRICE_NOT_CONFIGURED
  );
  assert.equal(
    checkoutErrorMessage(
      PRICING_MESSAGES.en.checkout,
      "CHECKOUT_FAILED"
    ),
    PRICING_MESSAGES.en.checkout.errors.CHECKOUT_FAILED
  );
  assert.equal(
    checkoutErrorMessage(PRICING_MESSAGES.ar.checkout, "UNKNOWN_CODE"),
    PRICING_MESSAGES.ar.checkout.unavailable
  );
});

test("billing account errors map stable codes and keep a fallback", () => {
  assert.equal(
    licenseErrorMessage(PRICING_MESSAGES.fr.license, "INVALID_LICENSE"),
    PRICING_MESSAGES.fr.license.errors.INVALID_LICENSE
  );
  assert.equal(
    licenseErrorMessage(
      PRICING_MESSAGES.en.license,
      "SUBSCRIPTION_INACTIVE"
    ),
    PRICING_MESSAGES.en.license.errors.SUBSCRIPTION_INACTIVE
  );
  assert.equal(
    licenseErrorMessage(
      PRICING_MESSAGES.ar.license,
      "UNKNOWN_CODE",
      "portalUnavailable"
    ),
    PRICING_MESSAGES.ar.license.portalUnavailable
  );
});

test("invoice statuses are localized and fall back safely", () => {
  assert.equal(
    invoiceStatusLabel(PRICING_MESSAGES.fr.license, "paid"),
    "payée"
  );
  assert.equal(
    invoiceStatusLabel(PRICING_MESSAGES.en.license, "PAID"),
    "paid"
  );
  assert.equal(
    invoiceStatusLabel(PRICING_MESSAGES.ar.license, "open"),
    "قيد الانتظار"
  );
  assert.equal(
    invoiceStatusLabel(PRICING_MESSAGES.fr.license, "custom"),
    "custom"
  );
  assert.equal(
    invoiceStatusLabel(PRICING_MESSAGES.fr.license, null),
    PRICING_MESSAGES.fr.license.invoiceUnknown
  );
});

test("pricing locale accepts every locale with a copy and rejects unknown values", () => {
  assert.equal(normalizePricingLocale("fr"), "fr");
  assert.equal(normalizePricingLocale("en-US"), "en");
  assert.equal(normalizePricingLocale("ar-DZ"), "ar");
  assert.equal(normalizePricingLocale("dz-DZ"), "dz");
  assert.equal(normalizePricingLocale("es-ES"), "es");
  assert.equal(normalizePricingLocale("pt-BR"), "pt");
  assert.equal(normalizePricingLocale("de"), null);
  assert.equal(normalizePricingLocale(undefined), null);
});

test("a localizable money page exists for every locale with pricing copy", () => {
  // A locale whose copy exists but whose URL does not is copy no crawler can
  // index: the money page is the only page a market can convert on.
  const cluster = getTranslatedCluster("/pricing");
  assert.ok(cluster, "/pricing must belong to a translated cluster");
  for (const locale of ["fr", "en", "es", "pt", "ar"]) {
    assert.ok(cluster[locale], `the money page has no ${locale} URL`);
    assert.match(cluster[locale], /^\//);
  }
});

test("Spanish and Portuguese pricing pages are left-to-right", () => {
  assert.equal(pricingDirection("es"), "ltr");
  assert.equal(pricingDirection("pt-BR"), "ltr");
});

test("Arabic pricing pages are right-to-left", () => {
  assert.equal(pricingDirection("ar"), "rtl");
  assert.equal(pricingDirection("ar-AE"), "rtl");
  assert.equal(pricingDirection("dz"), "rtl");
  assert.equal(pricingDirection("fr-FR"), "ltr");
  assert.equal(pricingDirection("en"), "ltr");
});
