import { currencyDivisor } from "../billing/format.js";

export const MARGIN_CURRENCIES = Object.freeze([
  "EUR",
  "USD",
  "GBP",
  "CHF",
  "CAD",
  "AED",
  "SAR",
  "DZD",
  "MAD",
  "TND",
  "XOF",
  "KWD",
]);

export const MARGIN_DEFAULTS = Object.freeze({
  currency: "EUR",
  price: 39.9,
  shippingCharged: 0,
  vatRatePct: 20,
  cogs: 9,
  shippingCost: 4.9,
  returnRatePct: 8,
  platformFeePct: 5,
  affiliateFeePct: 8,
  paymentFeePct: 1.5,
  paymentFeeFixed: 0.25,
  adCostPerOrder: 5,
  ordersPerMonth: 100,
  targetMarginPct: 20,
});

export const MARGIN_PRESETS = Object.freeze({
  tiktok: {
    platformFeePct: 5,
    affiliateFeePct: 10,
    paymentFeePct: 1.5,
    paymentFeeFixed: 0.25,
    adCostPerOrder: 8,
  },
  shopify: {
    platformFeePct: 0,
    affiliateFeePct: 0,
    paymentFeePct: 1.5,
    paymentFeeFixed: 0.25,
    adCostPerOrder: 6,
  },
  affiliate: {
    platformFeePct: 0,
    affiliateFeePct: 15,
    paymentFeePct: 2.9,
    paymentFeeFixed: 0.3,
    adCostPerOrder: 0,
  },
});

export const MARGIN_FIELDS = Object.freeze([
  { name: "price", group: "sale", type: "money", min: 0.01, max: 1e9, step: "0.01" },
  { name: "shippingCharged", group: "sale", type: "money", min: 0, max: 1e9, step: "0.01" },
  { name: "vatRatePct", group: "sale", type: "percent", min: 0, max: 99.99, step: "0.01" },
  { name: "cogs", group: "costs", type: "money", min: 0, max: 1e9, step: "0.01" },
  { name: "shippingCost", group: "costs", type: "money", min: 0, max: 1e9, step: "0.01" },
  { name: "returnRatePct", group: "costs", type: "percent", min: 0, max: 100, step: "0.1" },
  { name: "platformFeePct", group: "fees", type: "percent", min: 0, max: 100, step: "0.1" },
  { name: "affiliateFeePct", group: "fees", type: "percent", min: 0, max: 100, step: "0.1" },
  { name: "paymentFeePct", group: "fees", type: "percent", min: 0, max: 100, step: "0.01" },
  { name: "paymentFeeFixed", group: "fees", type: "money", min: 0, max: 1e9, step: "0.01" },
  { name: "adCostPerOrder", group: "acquisition", type: "money", min: 0, max: 1e9, step: "0.01" },
  { name: "ordersPerMonth", group: "acquisition", type: "count", min: 0, max: 1e7, step: "1" },
  { name: "targetMarginPct", group: "acquisition", type: "percent", min: 0, max: 99.99, step: "0.1" },
]);


const CURRENCY_PATTERN = /^[A-Z]{3}$/;

function coerceNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return Number.NaN;
  const cleaned = value.trim().replace(/\s/g, "").replace(",", ".");
  if (!cleaned) return Number.NaN;
  return Number(cleaned);
}

export function normalizeMarginInput(raw) {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const errors = [];
  const input = {};

  const currencySource =
    source.currency === undefined || source.currency === null
      ? MARGIN_DEFAULTS.currency
      : String(source.currency).trim().toUpperCase();
  if (!CURRENCY_PATTERN.test(currencySource)) {
    errors.push({ field: "currency", code: "MARGIN_CURRENCY_INVALID" });
  } else {
    input.currency = currencySource;
  }

  for (const field of MARGIN_FIELDS) {
    const provided = source[field.name];
    if (provided === undefined || provided === null) {
      input[field.name] = MARGIN_DEFAULTS[field.name];
      continue;
    }
    const value = coerceNumber(provided);
    if (!Number.isFinite(value)) {
      errors.push({
        field: field.name,
        code:
          typeof provided === "string" && !provided.trim()
            ? "MARGIN_FIELD_REQUIRED"
            : "MARGIN_FIELD_INVALID",
      });
      continue;
    }
    if (value < field.min || value > field.max) {
      errors.push({ field: field.name, code: "MARGIN_FIELD_RANGE" });
      continue;
    }
    input[field.name] = value;
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, input };
}

function roundRatio(numerator, denominator) {
  if (!(denominator > 0)) return null;
  return Math.round((numerator / denominator) * 1000) / 10;
}

function flag(code, severity) {
  return { code, severity };
}

export function computeMargin(input) {
  const currency = String(input.currency || MARGIN_DEFAULTS.currency).toUpperCase();
  const divisor = currencyDivisor(currency.toLowerCase());
  const toMinor = (value) => Math.round(Number(value) * divisor);

  const price = toMinor(input.price);
  const shippingCharged = toMinor(input.shippingCharged);
  const cogs = toMinor(input.cogs);
  const shippingCost = toMinor(input.shippingCost);
  const paymentFeeFixed = toMinor(input.paymentFeeFixed);
  const adCost = toMinor(input.adCostPerOrder);

  const gross = price + shippingCharged;
  const vatRate = input.vatRatePct;
  const vat = Math.round((gross * vatRate) / (100 + vatRate));
  const net = gross - vat;

  const platformFee = Math.round((gross * input.platformFeePct) / 100);
  const affiliateFee = Math.round((gross * input.affiliateFeePct) / 100);
  const paymentFee =
    Math.round((gross * input.paymentFeePct) / 100) + paymentFeeFixed;
  const fees = platformFee + affiliateFee + paymentFee;

  const costs = cogs + shippingCost + adCost;
  const profit = net - fees - costs;

  const returnRate = input.returnRatePct / 100;
  const returnCost = Math.round(returnRate * (adCost + 2 * shippingCost));
  const expectedProfit = profit - returnCost;

  const marginPct = roundRatio(profit, net);
  const expectedMarginPct = roundRatio(expectedProfit, net);

  const vatShare = vatRate / (100 + vatRate);
  const feeShare =
    (input.platformFeePct + input.affiliateFeePct + input.paymentFeePct) / 100;
  const availableShare = 1 - vatShare - feeShare;

  const thresholds = {
    breakevenAd: null,
    breakevenPrice: null,
    maxDiscountPct: null,
    targetPrice: null,
    priceReachable: availableShare > 0,
  };

  if (availableShare > 0) {
    const fixedCosts =
      paymentFeeFixed + cogs + shippingCost + adCost + returnCost;
    const breakevenGross = Math.ceil(fixedCosts / availableShare);
    const breakevenPrice = Math.max(0, breakevenGross - shippingCharged);
    thresholds.breakevenPrice = breakevenPrice;
    thresholds.maxDiscountPct = Math.max(
      0,
      Math.min(100, Math.floor((1 - breakevenPrice / price) * 1000) / 10),
    );

    const targetShare = targetDenominator(input.targetMarginPct, vatShare, feeShare);
    if (targetShare > 0) {
      const targetGross = Math.ceil(fixedCosts / targetShare);
      thresholds.targetPrice = Math.max(0, targetGross - shippingCharged);
    }
  }

  const profitBeforeAds =
    net -
    fees -
    (cogs + shippingCost);
  const adBreakeven =
    (profitBeforeAds - 2 * returnRate * shippingCost) / (1 + returnRate);
  thresholds.breakevenAd = Math.max(0, Math.floor(adBreakeven));

  const orders = input.ordersPerMonth;

  const flags = [];
  if (!thresholds.priceReachable) {
    thresholds.breakevenAd = null;
    flags.push(flag("FEES_ABOVE_REVENUE", "high"));
  } else if (expectedProfit < 0) {
    flags.push(flag("NEGATIVE_MARGIN", "high"));
  }
  if (
    thresholds.priceReachable &&
    thresholds.breakevenAd !== null &&
    adCost > 0 &&
    adCost > thresholds.breakevenAd
  ) {
    flags.push(flag("ADS_ABOVE_BREAKEVEN", "warn"));
  }
  if (expectedProfit >= 0 && expectedMarginPct !== null && expectedMarginPct < 10) {
    flags.push(flag("THIN_MARGIN", "warn"));
  }
  if (input.returnRatePct >= 15) {
    flags.push(flag("HIGH_RETURNS", "warn"));
  }
  if (
    thresholds.targetPrice !== null &&
    price < thresholds.targetPrice &&
    expectedProfit >= 0
  ) {
    flags.push(flag("BELOW_TARGET", "info"));
  }

  return {
    currency,
    divisor,
    input: { ...input },
    perOrder: {
      gross,
      vat,
      net,
      platformFee,
      affiliateFee,
      paymentFee,
      fees,
      cogs,
      shippingCost,
      adCost,
      costs,
      profit,
      marginPct,
      returnCost,
      expectedProfit,
      expectedMarginPct,
    },
    thresholds,
    monthly: {
      orders,
      expectedProfit: Math.round(expectedProfit * orders),
      netRevenue: Math.round(net * orders),
      adSpend: Math.round(adCost * orders),
    },
    flags,
  };
}

function targetDenominator(targetMarginPct, vatShare, feeShare) {
  const target = Math.min(Math.max(targetMarginPct, 0), 99.99) / 100;
  return (1 - vatShare) * (1 - target) - feeShare;
}

export function calculateMargin(raw) {
  const normalized = normalizeMarginInput(raw);
  if (!normalized.ok) {
    return { ok: false, errors: normalized.errors };
  }
  return { ok: true, result: computeMargin(normalized.input) };
}
