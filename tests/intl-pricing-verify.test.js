import test from "node:test";
import assert from "node:assert/strict";
import {
  INTL_VERIFY_CURRENCIES,
  checkIntlPricing,
  expectedOffers,
  offerPriceString,
} from "../lib/billing/intl-pricing-verify.js";
import { PRICE_BOOK } from "../lib/billing/pricing.js";

function render(currency) {
  const offers = expectedOffers(currency)
    .map(
      (offer) =>
        `{"@type":"Offer","price":"${offer.price}","priceCurrency":"${offer.currency}"}`,
    )
    .join(",");
  return `<script type="application/ld+json">{"@type":"Product","offers":[${offers}]}</script><section class="license" id="license"></section>`;
}

test("every verified currency exposes a monthly and a yearly offer", () => {
  for (const currency of INTL_VERIFY_CURRENCIES) {
    const intervals = expectedOffers(currency).map((offer) => offer.interval);
    assert.deepEqual(intervals, ["monthly", "yearly"], currency);
  }
});

test("a correctly rendered local pricing page passes", () => {
  for (const currency of INTL_VERIFY_CURRENCIES) {
    const result = checkIntlPricing(currency, render(currency));
    assert.equal(result.ok, true, `${currency}: ${result.errors.join(",")}`);
    assert.equal(result.currency, currency.toUpperCase());
  }
});

test("three-decimal Gulf currencies keep three decimals", () => {
  const [monthly] = expectedOffers("kwd");
  assert.match(monthly.price, /^\d+\.\d{3}$/);
  assert.equal(offerPriceString(3500, "kwd"), "3.500");
});

test("two-decimal currencies keep two decimals", () => {
  assert.equal(offerPriceString(1099, "usd"), "10.99");
  assert.equal(offerPriceString(149900, "dzd"), "1499.00");
});

test("a page charged in the wrong currency is rejected", () => {
  const result = checkIntlPricing("dzd", render("eur"));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.startsWith("MISSING_CURRENCY")));
});

test("a page with the wrong amount is rejected", () => {
  const html = render("usd").replace('"price":"10.99"', '"price":"9.99"');
  const result = checkIntlPricing("usd", html);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("MISSING_PRICE_MONTHLY"));
});

test("an empty body fails closed", () => {
  assert.equal(checkIntlPricing("usd", "").ok, false);
  assert.equal(checkIntlPricing("usd", "").errors[0], "EMPTY_HTML");
});

test("an unknown currency has no price-book entry", () => {
  const result = checkIntlPricing("zzz", "<html></html>");
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("NO_PRICE_BOOK_ENTRY"));
});

test("the production check covers every currency the price book sells", () => {
  const sellable = Object.keys(PRICE_BOOK.plans.pro.monthly);
  assert.deepEqual([...INTL_VERIFY_CURRENCIES].sort(), sellable.sort());
  assert.ok(INTL_VERIFY_CURRENCIES.length >= 34);
});
