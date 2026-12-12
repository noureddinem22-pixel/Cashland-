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

export function formatAmount(amount, currency = "eur") {
  const code = String(currency).toLowerCase();
  const divisor = ZERO_DECIMAL_CURRENCIES.has(code) ? 1 : 100;
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: code.toUpperCase(),
      minimumFractionDigits: 0,
      maximumFractionDigits: divisor === 1 ? 0 : 2,
    }).format(amount / divisor);
  } catch {
    return `${(amount / divisor).toFixed(divisor === 1 ? 0 : 2)} ${code.toUpperCase()}`;
  }
}
