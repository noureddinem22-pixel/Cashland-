import {
  buildUtmUrl,
  isHostAllowed,
  parseAllowedHosts,
  stripControl,
} from "../affiliate/links.js";

export const CATALOG_LIMITS = Object.freeze({
  maxProducts: 200,
  maxFeedBytes: 512 * 1024,
  timeoutMs: 6000,
  maxIdLength: 80,
  maxTitleLength: 140,
  maxDescriptionLength: 600,
  maxBrandLength: 80,
  maxPrice: 1_000_000,
});

export class CatalogError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "CatalogError";
    this.code = code;
  }
}

function text(value, max) {
  if (typeof value !== "string") return "";
  return stripControl(value).replace(/\s+/g, " ").trim().slice(0, max);
}

function httpsUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

function currencyCode(value) {
  const code = String(value || "")
    .trim()
    .toUpperCase();
  return /^[A-Z]{3}$/.test(code) ? code : null;
}

function priceValue(value) {
  if (value === null || value === undefined || value === "") return null;
  const amount =
    typeof value === "number" ? value : Number(String(value).trim().replace(",", "."));
  if (!Number.isFinite(amount) || amount < 0 || amount > CATALOG_LIMITS.maxPrice) {
    return null;
  }
  return Math.round(amount * 100) / 100;
}

export function normalizeProduct(raw, { allowedHosts = [] } = {}) {
  if (!raw || typeof raw !== "object") return null;

  const id = text(raw.id ?? raw.sku, CATALOG_LIMITS.maxIdLength);
  const title = text(raw.title ?? raw.name, CATALOG_LIMITS.maxTitleLength);
  const url = httpsUrl(raw.url ?? raw.link);
  const price = priceValue(raw.price);
  const currency = currencyCode(raw.currency);
  if (!id || !title || !url || price === null || !currency) return null;

  const image = httpsUrl(raw.image ?? raw.imageUrl);
  const product = {
    id,
    title,
    url: url.toString(),
    imageUrl: image ? image.toString() : null,
    price,
    currency,
    brand: text(raw.brand, CATALOG_LIMITS.maxBrandLength) || null,
    description: text(raw.description, CATALOG_LIMITS.maxDescriptionLength) || null,
    inStock: raw.inStock !== false,
    affiliateUrl: null,
  };

  // No tracked link is emitted until the destination host is explicitly allowed.
  if (allowedHosts.length > 0) {
    product.affiliateUrl = buildUtmUrl(
      product.url,
      { source: "dahka", medium: "affiliate", campaign: "catalog" },
      { allowedHosts },
    );
  }
  return product;
}

export function buildCatalog(
  payload,
  { allowedHosts = [], maxProducts = CATALOG_LIMITS.maxProducts } = {},
) {
  const items = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.products)
      ? payload.products
      : null;
  if (!items) {
    throw new CatalogError(
      "CATALOG_INVALID_SHAPE",
      "Feed payload must be an array or an object with a products array.",
    );
  }

  const seen = new Set();
  const products = [];
  let skipped = 0;

  for (const item of items) {
    if (products.length >= maxProducts) break;
    const product = normalizeProduct(item, { allowedHosts });
    if (!product || seen.has(product.id)) {
      skipped += 1;
      continue;
    }
    seen.add(product.id);
    products.push(product);
  }

  return { products, skipped };
}

export async function fetchCatalog({ env = process.env, fetchImpl = fetch } = {}) {
  const feedUrl = String(env.CLIC_DINO_FEED_URL || "").trim();
  const allowedHosts = parseAllowedHosts(env.AFFILIATE_ALLOWED_HOSTS);
  if (!feedUrl) return { configured: false, products: [], skipped: 0 };

  const feed = httpsUrl(feedUrl);
  if (!feed) {
    throw new CatalogError(
      "CATALOG_FEED_INVALID",
      "CLIC_DINO_FEED_URL must be an https URL.",
    );
  }
  if (allowedHosts.length > 0 && !isHostAllowed(feed, allowedHosts)) {
    throw new CatalogError(
      "CATALOG_HOST_NOT_ALLOWED",
      "Feed host is not listed in AFFILIATE_ALLOWED_HOSTS.",
    );
  }

  let response;
  try {
    response = await fetchImpl(feed.toString(), {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(CATALOG_LIMITS.timeoutMs),
    });
  } catch {
    throw new CatalogError("CATALOG_UNAVAILABLE", "Feed could not be reached.");
  }

  if (!response.ok) {
    throw new CatalogError(
      "CATALOG_UNAVAILABLE",
      `Feed responded with ${response.status}.`,
    );
  }

  const declared = Number(response.headers?.get?.("content-length") || 0);
  if (declared > CATALOG_LIMITS.maxFeedBytes) {
    throw new CatalogError("CATALOG_TOO_LARGE", "Feed exceeds the size limit.");
  }

  const body = await response.text();
  if (body.length > CATALOG_LIMITS.maxFeedBytes) {
    throw new CatalogError("CATALOG_TOO_LARGE", "Feed exceeds the size limit.");
  }

  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    throw new CatalogError("CATALOG_INVALID_JSON", "Feed is not valid JSON.");
  }

  const { products, skipped } = buildCatalog(payload, { allowedHosts });
  return { configured: true, products, skipped };
}
