import { currencyDecimals, currencyDivisor } from "./format.js";
import { getPrice } from "./pricing.js";

// Covers the 2-decimal, 3-decimal and non-EUR manual sales paths, so a deployed
// regression in local pricing is caught instead of silently charged as EUR.
export const INTL_VERIFY_CURRENCIES = Object.freeze([
  "usd",
  "gbp",
  "aed",
  "kwd",
  "dzd",
]);

export function offerPriceString(amount, currency) {
  return (amount / currencyDivisor(currency)).toFixed(currencyDecimals(currency));
}

export function expectedOffers(currency, plan = "pro") {
  const code = String(currency).toUpperCase();
  const offers = [];
  for (const interval of ["monthly", "yearly"]) {
    const amount = getPrice(plan, interval, currency);
    if (amount) {
      offers.push({
        interval,
        currency: code,
        price: offerPriceString(amount, currency),
      });
    }
  }
  return offers;
}

export function checkIntlPricing(currency, html) {
  const code = String(currency || "").toUpperCase();
  if (typeof html !== "string" || html.length === 0) {
    return { currency: code, ok: false, errors: ["EMPTY_HTML"] };
  }
  const offers = expectedOffers(currency);
  if (offers.length === 0) {
    return { currency: code, ok: false, errors: ["NO_PRICE_BOOK_ENTRY"] };
  }

  const errors = [];
  for (const offer of offers) {
    if (!html.includes(`"priceCurrency":"${offer.currency}"`)) {
      errors.push(`MISSING_CURRENCY_${offer.interval.toUpperCase()}`);
    } else if (!html.includes(`"price":"${offer.price}"`)) {
      errors.push(`MISSING_PRICE_${offer.interval.toUpperCase()}`);
    }
  }

  return { currency: code, ok: errors.length === 0, errors };
}
