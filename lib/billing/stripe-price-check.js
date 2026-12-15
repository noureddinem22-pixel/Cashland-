const STRIPE_INTERVALS = Object.freeze({
  monthly: "month",
  yearly: "year",
});

export function expectedStripeInterval(interval) {
  return STRIPE_INTERVALS[interval] || "";
}

export function validateStripePrice(price, { interval, currency, amount } = {}) {
  const errors = [];
  if (!price || typeof price !== "object") {
    return ["price is unreadable"];
  }
  if (price.active !== true) errors.push("price is inactive");
  if (price.type !== "recurring") errors.push("price is not recurring");
  const expectedInterval = expectedStripeInterval(interval);
  if (expectedInterval && price.recurring?.interval !== expectedInterval) {
    errors.push(
      `recurring interval is ${price.recurring?.interval || "missing"}, expected ${expectedInterval}`,
    );
  }
  if (currency && price.currency !== currency) {
    errors.push(`currency is ${price.currency || "missing"}, expected ${currency}`);
  }
  if (Number.isInteger(amount) && amount > 0 && price.unit_amount !== amount) {
    errors.push(`amount is ${price.unit_amount ?? "missing"}, expected ${amount}`);
  }
  return errors;
}
