const ZERO_DECIMAL_CURRENCIES = new Set([
  "bif",
  "clp",
  "djf",
  "gnf",
  "jpy",
  "kmf",
  "krw",
  "mga",
  "pyg",
  "rwf",
  "ugx",
  "vnd",
  "vuv",
  "xaf",
  "xof",
  "xpf",
]);

const THREE_DECIMAL_CURRENCIES = new Set(["bhd", "jod", "kwd", "omr", "tnd"]);

export function currencyDivisor(code) {
  const normalized = String(code).toLowerCase();
  if (THREE_DECIMAL_CURRENCIES.has(normalized)) return 1000;
  if (ZERO_DECIMAL_CURRENCIES.has(normalized)) return 1;
  return 100;
}

export function currencyDecimals(code) {
  const divisor = currencyDivisor(String(code).toLowerCase());
  return divisor === 1 ? 0 : divisor === 1000 ? 3 : 2;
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
