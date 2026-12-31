// ISO 4217 minor units, list-one published 2026-09-17. A code outside these
// tables keeps ISO's two-decimal default.
const ZERO_DECIMAL_CURRENCIES = new Set([
  "bif",
  "clp",
  "djf",
  "gnf",
  "isk",
  "jpy",
  "kmf",
  "krw",
  "pyg",
  "rwf",
  "ugx",
  "uyi",
  "vnd",
  "vuv",
  "xaf",
  "xof",
  "xpf",
]);

const THREE_DECIMAL_CURRENCIES = new Set(["bhd", "iqd", "jod", "kwd", "lyd", "omr", "tnd"]);
const FOUR_DECIMAL_CURRENCIES = new Set(["clf", "uyw"]);

export function currencyDivisor(code) {
  const normalized = String(code).toLowerCase();
  if (FOUR_DECIMAL_CURRENCIES.has(normalized)) return 10000;
  if (THREE_DECIMAL_CURRENCIES.has(normalized)) return 1000;
  if (ZERO_DECIMAL_CURRENCIES.has(normalized)) return 1;
  return 100;
}

export function currencyDecimals(code) {
  const divisor = currencyDivisor(String(code).toLowerCase());
  if (divisor === 1) return 0;
  if (divisor === 1000) return 3;
  if (divisor === 10000) return 4;
  return 2;
}

export function formatMoney(amount, currency = "eur", locale = "fr-FR") {
  const code = String(currency).toLowerCase();
  const digits = currencyDecimals(code);
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code.toUpperCase(),
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(amount / currencyDivisor(code));
  } catch {
    return `${(amount / currencyDivisor(code)).toFixed(digits)} ${code.toUpperCase()}`;
  }
}

export function formatAmount(amount, currency = "eur") {
  return formatMoney(amount, currency, "fr-FR");
}
