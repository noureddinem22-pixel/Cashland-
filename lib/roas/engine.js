import { currencyDivisor } from "../billing/format.js";

export const ROAS_CURRENCIES = Object.freeze([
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

export const MAX_ROAS_LINES = 25;

export const ROAS_GLOBAL_FIELDS = Object.freeze([
  { name: "vatRatePct", kind: "percent", min: 0, max: 99.99, step: "0.01" },
  { name: "platformFeePct", kind: "percent", min: 0, max: 100, step: "0.1" },
  { name: "affiliateFeePct", kind: "percent", min: 0, max: 100, step: "0.1" },
  { name: "paymentFeePct", kind: "percent", min: 0, max: 100, step: "0.01" },
  { name: "paymentFeeFixed", kind: "money", min: 0, max: 1e9, step: "0.01" },
  {
    name: "shippingCostPerOrder",
    kind: "money",
    min: 0,
    max: 1e9,
    step: "0.01",
  },
]);

export const ROAS_LINE_FIELDS = Object.freeze([
  { name: "adSpend", kind: "money", min: 0, max: 1e9, step: "0.01" },
  { name: "revenue", kind: "money", min: 0, max: 1e9, step: "0.01" },
  { name: "cogs", kind: "money", min: 0, max: 1e9, step: "0.01" },
  { name: "orders", kind: "count", min: 0, max: 1e7, step: "1" },
]);

const DEFAULT_LINES = Object.freeze([
  { label: "TikTok", adSpend: 600, revenue: 1800, cogs: 450, orders: 60 },
  { label: "Meta", adSpend: 250, revenue: 1000, cogs: 250, orders: 30 },
]);

export const ROAS_DEFAULTS = Object.freeze({
  currency: "EUR",
  vatRatePct: 20,
  platformFeePct: 5,
  affiliateFeePct: 8,
  paymentFeePct: 1.5,
  paymentFeeFixed: 0.25,
  shippingCostPerOrder: 4.9,
  lines: DEFAULT_LINES,
});

const CURRENCY_PATTERN = /^[A-Z]{3}$/;

function coerceNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return Number.NaN;
  const cleaned = value.trim().replace(/\s/g, "").replace(",", ".");
  if (!cleaned) return Number.NaN;
  return Number(cleaned);
}

function validateNumber(field, provided, errors, prefix = "") {
  const name = `${prefix}${field.name}`;
  if (provided === undefined || provided === null) {
    errors.push({ field: name, code: "ROAS_FIELD_REQUIRED" });
    return null;
  }
  const parsed = coerceNumber(provided);
  if (!Number.isFinite(parsed)) {
    errors.push({ field: name, code: "ROAS_FIELD_INVALID" });
    return null;
  }
  if (parsed < field.min || parsed > field.max) {
    errors.push({ field: name, code: "ROAS_FIELD_RANGE" });
    return null;
  }
  return parsed;
}

export function normalizeRoasInput(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const errors = [];
  const input = {};

  const currencySource =
    source.currency === undefined || source.currency === null
      ? ROAS_DEFAULTS.currency
      : String(source.currency).trim().toUpperCase();
  if (!CURRENCY_PATTERN.test(currencySource)) {
    errors.push({ field: "currency", code: "ROAS_CURRENCY_INVALID" });
  } else {
    input.currency = currencySource;
  }

  for (const field of ROAS_GLOBAL_FIELDS) {
    const provided = source[field.name];
    if (provided === undefined || provided === null) {
      input[field.name] = ROAS_DEFAULTS[field.name];
      continue;
    }
    const value = validateNumber(field, provided, errors);
    if (value !== null) input[field.name] = value;
  }

  const rawLines = source.lines;
  if (rawLines === undefined || rawLines === null) {
    input.lines = ROAS_DEFAULTS.lines.map((line) => ({ ...line }));
  } else if (!Array.isArray(rawLines)) {
    errors.push({ field: "lines", code: "ROAS_LINES_INVALID" });
    input.lines = [];
  } else if (rawLines.length === 0) {
    errors.push({ field: "lines", code: "ROAS_LINES_REQUIRED" });
    input.lines = [];
  } else if (rawLines.length > MAX_ROAS_LINES) {
    errors.push({ field: "lines", code: "ROAS_LINES_TOO_MANY" });
    input.lines = [];
  } else {
    input.lines = rawLines.map((line, index) => {
      const prefix = `lines[${index}].`;
      const row =
        line && typeof line === "object" && !Array.isArray(line) ? line : {};
      const normalized = {
        label: String(row.label ?? "")
          .trim()
          .slice(0, 60),
      };
      for (const field of ROAS_LINE_FIELDS) {
        normalized[field.name] = validateNumber(
          field,
          row[field.name],
          errors,
          prefix,
        );
      }
      return normalized;
    });
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, input };
}

function round2(value) {
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 100) / 100;
}

function ratio(numerator, denominator) {
  if (!denominator) return null;
  return round2(numerator / denominator);
}

function flag(code, severity) {
  return { code, severity };
}

function pushFlags(metrics, flags) {
  if (metrics.adSpend === 0) {
    flags.push(flag("NO_AD_SPEND", "warn"));
    return;
  }
  if (
    metrics.breakevenRoas !== null &&
    metrics.roasHt !== null &&
    metrics.roasHt < metrics.breakevenRoas
  ) {
    flags.push(flag("BELOW_BREAKEVEN_ROAS", "high"));
  }
  if (metrics.profit < 0) {
    flags.push(flag("NEGATIVE_PROFIT", "high"));
  } else if (
    metrics.marginPct !== null &&
    metrics.marginPct > 0 &&
    metrics.marginPct < 15
  ) {
    flags.push(flag("THIN_MARGIN", "warn"));
  }
  if (metrics.orders === 0) {
    flags.push(flag("NO_ORDERS", "warn"));
  }
  if (
    metrics.maxCpa !== null &&
    metrics.cpa !== null &&
    metrics.cpa > metrics.maxCpa
  ) {
    flags.push(flag("CPA_ABOVE_BREAKEVEN", "warn"));
  }
}

function emptyTotals() {
  return {
    adSpend: 0,
    gross: 0,
    vat: 0,
    net: 0,
    platformFee: 0,
    affiliateFee: 0,
    paymentFee: 0,
    fees: 0,
    cogs: 0,
    shipping: 0,
    contribution: 0,
    profit: 0,
    orders: 0,
  };
}

function totalsMetrics(totals) {
  return {
    ...totals,
    roasHt: ratio(totals.net, totals.adSpend),
    roasGross: ratio(totals.gross, totals.adSpend),
    roi: ratio(totals.profit, totals.adSpend),
    cpa: totals.orders ? Math.round(totals.adSpend / totals.orders) : null,
    maxCpa: totals.orders
      ? Math.round(totals.contribution / totals.orders)
      : null,
    aov: totals.orders ? Math.round(totals.gross / totals.orders) : null,
    breakevenRoas:
      totals.contribution > 0
        ? ratio(totals.net, totals.contribution)
        : null,
    marginPct:
      totals.net > 0 ? round2((totals.contribution / totals.net) * 100) : null,
  };
}

export function computeRoas(input) {
  const currency = String(
    input.currency || ROAS_DEFAULTS.currency,
  ).toUpperCase();
  const divisor = currencyDivisor(currency.toLowerCase());
  const toMinor = (value) => Math.round(Number(value) * divisor);
  const vatRate = Number(input.vatRatePct);
  const platformFeePct = Number(input.platformFeePct);
  const affiliateFeePct = Number(input.affiliateFeePct);
  const paymentFeePct = Number(input.paymentFeePct);
  const paymentFeeFixed = toMinor(input.paymentFeeFixed);
  const shippingPerOrder = toMinor(input.shippingCostPerOrder);

  const totals = emptyTotals();
  const lines = input.lines.map((line, index) => {
    const adSpend = toMinor(line.adSpend);
    const gross = toMinor(line.revenue);
    const cogs = toMinor(line.cogs);
    const orders = Math.round(Number(line.orders));

    const vat = Math.round((gross * vatRate) / (100 + vatRate));
    const net = gross - vat;
    const platformFee = Math.round((gross * platformFeePct) / 100);
    const affiliateFee = Math.round((gross * affiliateFeePct) / 100);
    const paymentFee =
      Math.round((gross * paymentFeePct) / 100) + paymentFeeFixed * orders;
    const fees = platformFee + affiliateFee + paymentFee;
    const shipping = shippingPerOrder * orders;
    const contribution = net - cogs - shipping - fees;
    const profit = contribution - adSpend;

    const metrics = {
      adSpend,
      gross,
      vat,
      net,
      platformFee,
      affiliateFee,
      paymentFee,
      fees,
      cogs,
      shipping,
      contribution,
      profit,
      orders,
      roasHt: ratio(net, adSpend),
      roasGross: ratio(gross, adSpend),
      roi: ratio(profit, adSpend),
      cpa: orders ? Math.round(adSpend / orders) : null,
      maxCpa: orders ? Math.round(contribution / orders) : null,
      aov: orders ? Math.round(gross / orders) : null,
      breakevenRoas: contribution > 0 ? ratio(net, contribution) : null,
      marginPct: net > 0 ? round2((contribution / net) * 100) : null,
    };

    for (const key of Object.keys(totals)) {
      totals[key] += metrics[key];
    }

    const flags = [];
    pushFlags(metrics, flags);
    return { index, label: line.label, input: { ...line }, metrics, flags };
  });

  const metrics = totalsMetrics(totals);
  const flags = [];
  pushFlags(metrics, flags);

  return {
    currency,
    divisor,
    input: { ...input, lines: input.lines.map((line) => ({ ...line })) },
    lines,
    totals: metrics,
    flags,
  };
}

export function calculateRoas(raw) {
  const normalized = normalizeRoasInput(raw);
  if (!normalized.ok) return { ok: false, errors: normalized.errors };
  return { ok: true, result: computeRoas(normalized.input) };
}

function decimalCell(value, divisor) {
  const digits = divisor === 1 ? 0 : divisor === 1000 ? 3 : 2;
  return (value / divisor).toFixed(digits);
}

function ratioCell(value) {
  return value === null || value === undefined ? "" : value.toFixed(2);
}

function safeText(value) {
  const text = String(value ?? "");
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

export function buildRoasCsv(result) {
  const { currency, divisor } = result;
  const money = (value) => decimalCell(value, divisor);
  const totalRow = (() => {
    const t = result.totals;
    return [
      "TOTAL",
      money(t.adSpend),
      money(t.gross),
      money(t.net),
      money(t.vat),
      money(t.cogs),
      money(t.shipping),
      money(t.fees),
      money(t.paymentFee),
      money(t.contribution),
      money(t.profit),
      String(t.orders),
      ratioCell(t.roasHt),
      ratioCell(t.roasGross),
      t.cpa === null ? "" : money(t.cpa),
      ratioCell(t.breakevenRoas),
    ];
  })();
  const rows = [
    [
      "Campagne",
      "Budget publicitaire",
      "CA TTC",
      "CA HT",
      "TVA",
      "COGS",
      "Livraison",
      "Commissions",
      "Frais de paiement",
      "Marge avant pub",
      "Profit",
      "Commandes",
      "ROAS HT",
      "ROAS TTC",
      "CPA",
      "ROAS d'equilibre",
    ],
    ...result.lines.map((line) => {
      const m = line.metrics;
      return [
        line.label,
        money(m.adSpend),
        money(m.gross),
        money(m.net),
        money(m.vat),
        money(m.cogs),
        money(m.shipping),
        money(m.fees),
        money(m.paymentFee),
        money(m.contribution),
        money(m.profit),
        String(m.orders),
        ratioCell(m.roasHt),
        ratioCell(m.roasGross),
        m.cpa === null ? "" : money(m.cpa),
        ratioCell(m.breakevenRoas),
      ];
    }),
    totalRow,
    ["Devise", currency],
    ["TVA appliquee", `${result.input.vatRatePct} %`],
  ];
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((cell) => `"${safeText(cell).replace(/"/g, '""')}"`)
          .join(";"),
      )
      .join("\r\n") +
    "\r\n"
  );
}
