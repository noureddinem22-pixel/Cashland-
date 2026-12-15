const POLAR_INTERVALS = Object.freeze({
  monthly: "month",
  yearly: "year",
});

export function expectedPolarInterval(interval) {
  return POLAR_INTERVALS[interval] || "";
}

function productPrices(product) {
  return Array.isArray(product?.prices) ? product.prices.filter(Boolean) : [];
}

function priceForCurrency(product, currency) {
  const prices = productPrices(product);
  if (!currency) return prices[0] || null;
  const code = String(currency).toLowerCase();
  return (
    prices.find((price) => String(price.price_currency || "").toLowerCase() === code) ||
    null
  );
}

// Validates a Polar product against the expected interval, currency and
// price-book amount. Polar exposes recurring metadata at the product level on
// some API versions and on each price on others, so both are accepted.
export function validatePolarProduct(product, { interval, currency, amount } = {}) {
  const errors = [];
  if (!product || typeof product !== "object") {
    return ["product is unreadable"];
  }
  if (product.is_archived === true) errors.push("product is archived");

  const prices = productPrices(product);
  const price = priceForCurrency(product, currency);
  const expectedInterval = expectedPolarInterval(interval);

  const isRecurring =
    typeof product.is_recurring === "boolean"
      ? product.is_recurring
      : prices.some(
          (entry) => Boolean(entry.recurring_interval) || entry.type === "recurring",
        );
  if (!isRecurring) errors.push("product is not recurring");

  const actualInterval =
    product.recurring_interval ||
    price?.recurring_interval ||
    prices[0]?.recurring_interval ||
    "";
  if (expectedInterval && actualInterval !== expectedInterval) {
    errors.push(
      `recurring interval is ${actualInterval || "missing"}, expected ${expectedInterval}`,
    );
  }

  if (currency && !price) {
    errors.push(`currency ${currency} not found in product prices`);
  }
  if (price?.type && price.type !== "recurring") {
    errors.push("price is not recurring");
  }
  if (
    Number.isInteger(amount) &&
    amount > 0 &&
    price &&
    Number(price.price_amount) !== amount
  ) {
    errors.push(`amount is ${price.price_amount ?? "missing"}, expected ${amount}`);
  }
  return errors;
}
