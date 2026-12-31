import test from "node:test";
import assert from "node:assert/strict";

import {
  PRICE_BOOK,
  detectCountry,
  getPrice,
  listDisplayCurrencies,
  resolvePricingContext,
} from "../lib/billing/pricing.js";
import { currencyDecimals, currencyDivisor } from "../lib/billing/format.js";

const SOLD = Object.keys(PRICE_BOOK.plans.pro.monthly);

// Countries routed by COUNTRY_CURRENCY; each must resolve to a currency we sell.
const MAPPED_COUNTRIES = [
  "FR", "BE", "LU", "DE", "AT", "ES", "IT", "NL", "PT", "IE", "FI", "GR", "SK",
  "SI", "EE", "LV", "LT", "MT", "CY", "HR", "BG", "RO", "CZ", "HU", "PL", "SE",
  "DK", "NO", "GB", "CH", "US", "CA", "AU", "NZ", "AE", "SA", "QA", "KW", "BH",
  "OM", "JO", "TN", "MA", "DZ", "EG", "IN", "PK", "BR", "MX", "ZA", "NG", "KE",
  "CI", "SN", "CM", "TR",
];

test("every displayed currency is sold on both intervals", () => {
  for (const currency of listDisplayCurrencies()) {
    assert.ok(getPrice("pro", "monthly", currency), `${currency} monthly`);
    assert.ok(getPrice("pro", "yearly", currency), `${currency} yearly`);
  }
});

test("the pricing table and the money formatter agree on ISO minor units", () => {
  for (const currency of SOLD) {
    // Two duplicate decimal tables drive display and formatting; a drift between
    // them silently multiplies a price by 10 or 100.
    assert.equal(currencyDivisor(currency), 10 ** currencyDecimals(currency), currency);
    for (const interval of ["monthly", "yearly"]) {
      const amount = getPrice("pro", interval, currency);
      assert.ok(Number.isInteger(amount) && amount > 0, `${currency} ${interval}`);
    }
  }
});

test("a visitor from every mapped country resolves to a sellable price", () => {
  for (const country of MAPPED_COUNTRIES) {
    const headers = { "x-vercel-ip-country": country };
    assert.equal(detectCountry(headers), country);
    const context = resolvePricingContext({ headers, env: {} });
    assert.ok(SOLD.includes(context.currency), `${country} -> ${context.currency}`);
    assert.ok(context.amount > 0, `${country} amount`);
  }
});

test("the annual price is cheaper than twelve monthly payments in every currency", () => {
  for (const currency of SOLD) {
    const monthly = getPrice("pro", "monthly", currency);
    const yearly = getPrice("pro", "yearly", currency);
    assert.ok(yearly < monthly * 12, `${currency}: ${yearly} >= ${monthly * 12}`);
  }
});
