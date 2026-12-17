import { asList, asNumber, asString, round2 } from "./validation.js";

function isHttpsUrl(value) {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function summarizeCatalog(input = {}) {
  const raw = asList(input.products, { name: "products", max: 200, min: 0 });
  const warnings = [];
  const brands = new Set();
  const categories = new Set();
  const currencies = new Set();
  const notReady = [];
  const prices = [];
  let readyCount = 0;

  const products = raw.map((product, index) => {
    const title = asString(product?.title, {
      name: `products[${index}].title`,
      max: 200,
    });
    const price = asNumber(product?.price, {
      name: `products[${index}].price`,
      min: 0,
      max: 1000000,
    });
    const currency =
      product?.currency === undefined || product?.currency === null
        ? null
        : asString(product.currency, {
            name: `products[${index}].currency`,
            max: 3,
          }).toUpperCase();
    const brand = asString(product?.brand, {
      name: `products[${index}].brand`,
      max: 120,
      required: false,
      fallback: "Sans marque",
    });
    const category = asString(product?.category, {
      name: `products[${index}].category`,
      max: 120,
      required: false,
      fallback: "non classé",
    });
    const stock = asNumber(product?.stock, {
      name: `products[${index}].stock`,
      min: 0,
      max: 1000000,
      required: false,
      fallback: 0,
      integer: true,
    });

    brands.add(brand);
    categories.add(category);
    if (currency) currencies.add(currency);
    if (currency) prices.push(price);

    const reasons = [];
    if (!currency) reasons.push("devise manquante");
    if (!(price > 0)) reasons.push("prix nul");
    if (!isHttpsUrl(product?.image)) reasons.push("image https manquante");
    if (stock <= 0) reasons.push("stock indisponible");
    if (reasons.length === 0) readyCount += 1;
    else notReady.push({ title, reasons });

    return {
      title,
      price,
      currency,
      brand,
      category,
      stock,
      imageReady: isHttpsUrl(product?.image),
      readyToPublish: reasons.length === 0,
    };
  });

  if (currencies.size > 1) {
    warnings.push("MIXED_CURRENCY");
  }
  if (products.length === 0) {
    warnings.push("EMPTY_CATALOG");
  }
  if (notReady.length > 0) {
    warnings.push("SOME_PRODUCTS_NOT_READY");
  }

  const priceRange =
    currencies.size === 1 && prices.length > 0
      ? { min: Math.min(...prices), max: Math.max(...prices) }
      : null;
  const averagePrice =
    currencies.size === 1 && prices.length > 0
      ? round2(prices.reduce((sum, price) => sum + price, 0) / prices.length)
      : null;

  return {
    count: products.length,
    readyCount,
    readyToPublish: products.length > 0 && readyCount === products.length,
    currency: currencies.size === 1 ? [...currencies][0] : null,
    brands: [...brands].sort(),
    categories: [...categories].sort(),
    priceRange,
    averagePrice,
    notReady,
    products,
    warnings,
  };
}
