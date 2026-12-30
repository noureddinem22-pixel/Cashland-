// Validates owner-supplied payment pages and emits the MANUAL_ORDER_URL[_<CUR>]
// env block. This is the no-API path: the owner creates a Stripe Payment Link,
// PayPal, Revolut, Wise or Shopify page in that provider's dashboard and pastes
// the URL here. We never invent a URL or call a provider API — we only check
// that the page is HTTPS and map it to a price-book currency.
import { PRICE_BOOK, normalizeCurrency } from "./pricing.js";

// Known payment hosts get a positive flag; unknown hosts are allowed but
// reported so the owner can double-check a typo before taking money.
const KNOWN_HOSTS = Object.freeze([
  "paypal.com",
  "paypal.me",
  "stripe.com",
  "buy.stripe.com",
  "checkout.stripe.com",
  "revolut.me",
  "revolut.com",
  "wise.com",
  "shopify.com",
  "myshopify.com",
  "lemonsqueezy.com",
  "gumroad.com",
  "sumup.com",
  "square.link",
]);

function isKnownHost(hostname) {
  return KNOWN_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

export function validatePaymentLink(raw) {
  const value = String(raw || "").trim();
  if (!value) return { ok: false, code: "EMPTY" };
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, code: "INVALID_URL" };
  }
  if (parsed.protocol !== "https:") return { ok: false, code: "HTTPS_REQUIRED" };
  if (!parsed.hostname.includes(".")) return { ok: false, code: "INVALID_HOST" };
  return {
    ok: true,
    code: "OK",
    url: value,
    host: parsed.hostname.toLowerCase(),
    known: isKnownHost(parsed.hostname.toLowerCase()),
  };
}

function priceBookCurrencies() {
  return new Set(Object.keys(PRICE_BOOK.plans.pro.monthly));
}

// links: { EUR: "https://…", USD: "https://…" }. Returns the env lines to paste
// into the Vercel dashboard plus any per-currency errors. The default currency's
// link also becomes the base MANUAL_ORDER_URL so other currencies fall back to it.
export function buildPaymentLinkEnv({
  links = {},
  defaultCurrency = PRICE_BOOK.defaultCurrency,
} = {}) {
  const known = priceBookCurrencies();
  const defaultCode = normalizeCurrency(defaultCurrency) || PRICE_BOOK.defaultCurrency;
  const errors = [];
  const lines = [];
  let base = null;

  for (const [rawCurrency, rawUrl] of Object.entries(links)) {
    const currency = normalizeCurrency(rawCurrency);
    if (!currency || !known.has(currency)) {
      errors.push({ currency: rawCurrency, code: "UNKNOWN_CURRENCY" });
      continue;
    }
    const check = validatePaymentLink(rawUrl);
    if (!check.ok) {
      errors.push({ currency, code: check.code });
      continue;
    }
    lines.push(`MANUAL_ORDER_URL_${currency.toUpperCase()}=${check.url}`);
    if (currency === defaultCode) base = check.url;
  }

  if (base) lines.unshift(`MANUAL_ORDER_URL=${base}`);
  return { ok: errors.length === 0, defaultCurrency: defaultCode, lines, errors };
}
