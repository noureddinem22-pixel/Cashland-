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

function currencyDivisor(code) {
  if (THREE_DECIMAL_CURRENCIES.has(code)) return 1000;
  if (ZERO_DECIMAL_CURRENCIES.has(code)) return 1;
  return 100;
}

export function formatAmount(amount, currency = "eur") {
  const code = String(currency).toLowerCase();
  const divisor = currencyDivisor(code);
  const digits = divisor === 1 ? 0 : divisor === 1000 ? 3 : 2;
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: code.toUpperCase(),
      minimumFractionDigits: 0,
      maximumFractionDigits: digits,
    }).format(amount / divisor);
  } catch {
    return `${(amount / divisor).toFixed(digits)} ${code.toUpperCase()}`;
  }
}
