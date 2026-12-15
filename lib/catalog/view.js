export function catalogPriceLabel(price, currency, locale) {
  if (price === null || price === undefined || price === "") return "";
  const amount = Number(price);
  const code = String(currency || "").toUpperCase();
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(code)) return "";
  try {
    return new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR", {
      style: "currency",
      currency: code,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${code}`;
  }
}

export function catalogOutboundUrl(product) {
  const url = product?.affiliateUrl;
  return typeof url === "string" && url.startsWith("https://") ? url : null;
}
