import { currencyDecimals, currencyDivisor } from "../billing/format.js";

export const VAT_CURRENCIES = Object.freeze([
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

export const VAT_RATES = Object.freeze([20, 10, 5.5, 2.1]);

export const VAT_BASES = Object.freeze(["ht", "ttc"]);

export const VAT_ROUNDING = Object.freeze(["line", "total"]);

export const MAX_VAT_LINES = 50;

export const VAT_AMOUNT_DEFAULTS = Object.freeze({
  currency: "EUR",
  value: 100,
  basis: "ht",
  ratePct: 20,
});

export const VAT_LINE_DEFAULTS = Object.freeze([
  { label: "", quantity: 2, unitPrice: 19.9, basis: "ht", ratePct: 20 },
  { label: "", quantity: 1, unitPrice: 4.9, basis: "ht", ratePct: 20 },
]);

export const VAT_INVOICE_DEFAULTS = Object.freeze({
  currency: "EUR",
  rounding: "line",
  lines: VAT_LINE_DEFAULTS,
});

const CURRENCY_PATTERN = /^[A-Z]{3}$/;
const MAX_AMOUNT = 1e9;
const MAX_QUANTITY = 1e6;
const MAX_RATE = 99.99;

function coerceNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return Number.NaN;
  const cleaned = value.trim().replace(/\s/g, "").replace(",", ".");
  if (!cleaned) return Number.NaN;
  return Number(cleaned);
}

function readField(source, field, { min, max, code }) {
  const provided = source[field];
  if (provided === undefined || provided === null) {
    return { ok: false, error: { field, code: "VAT_FIELD_REQUIRED" } };
  }
  const value = coerceNumber(provided);
  if (!Number.isFinite(value)) {
    return {
      ok: false,
      error: {
        field,
        code:
          typeof provided === "string" && !provided.trim()
            ? "VAT_FIELD_REQUIRED"
            : "VAT_FIELD_INVALID",
      },
    };
  }
  if (value < min || value > max) {
    return { ok: false, error: { field, code: code || "VAT_FIELD_RANGE" } };
  }
  return { ok: true, value };
}

export function normalizeVatCurrency(value) {
  const code =
    value === undefined || value === null
      ? "EUR"
      : String(value).trim().toUpperCase();
  return CURRENCY_PATTERN.test(code)
    ? { ok: true, currency: code }
    : { ok: false, error: { field: "currency", code: "VAT_CURRENCY_INVALID" } };
}

export function normalizeAmountInput(raw) {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const errors = [];

  const currency = normalizeVatCurrency(source.currency);
  if (!currency.ok) errors.push(currency.error);

  const value = readField(source, "value", { min: 0, max: MAX_AMOUNT });
  if (!value.ok) errors.push(value.error);

  const rate = readField(source, "ratePct", { min: 0, max: MAX_RATE });
  if (!rate.ok) errors.push(rate.error);

  const basis = source.basis === undefined ? "ht" : String(source.basis);
  if (!VAT_BASES.includes(basis)) {
    errors.push({ field: "basis", code: "VAT_BASIS_INVALID" });
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    input: {
      currency: currency.currency,
      value: value.value,
      ratePct: rate.value,
      basis,
    },
  };
}

function normalizeLine(line, index) {
  const errors = [];
  const prefix = `lines[${index}]`;
  const source =
    line && typeof line === "object" && !Array.isArray(line) ? line : {};

  const quantity = readField(source, "quantity", {
    min: 0,
    max: MAX_QUANTITY,
  });
  if (!quantity.ok) {
    errors.push({ ...quantity.error, field: `${prefix}.quantity` });
  }

  const unitPrice = readField(source, "unitPrice", {
    min: 0,
    max: MAX_AMOUNT,
  });
  if (!unitPrice.ok) {
    errors.push({ ...unitPrice.error, field: `${prefix}.unitPrice` });
  }

  const rate = readField(source, "ratePct", { min: 0, max: MAX_RATE });
  if (!rate.ok) {
    errors.push({ ...rate.error, field: `${prefix}.ratePct` });
  }

  const basis = source.basis === undefined ? "ht" : String(source.basis);
  if (!VAT_BASES.includes(basis)) {
    errors.push({ field: `${prefix}.basis`, code: "VAT_BASIS_INVALID" });
  }

  const label = String(source.label ?? "").trim().slice(0, 80);

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    line: {
      label,
      quantity: quantity.value,
      unitPrice: unitPrice.value,
      basis,
      ratePct: rate.value,
    },
  };
}

export function normalizeInvoiceInput(raw) {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const errors = [];

  const currency = normalizeVatCurrency(source.currency);
  if (!currency.ok) errors.push(currency.error);

  const rounding = source.rounding === undefined ? "line" : String(source.rounding);
  if (!VAT_ROUNDING.includes(rounding)) {
    errors.push({ field: "rounding", code: "VAT_ROUNDING_INVALID" });
  }

  if (!Array.isArray(source.lines) || source.lines.length === 0) {
    errors.push({ field: "lines", code: "VAT_LINES_REQUIRED" });
  } else if (source.lines.length > MAX_VAT_LINES) {
    errors.push({ field: "lines", code: "VAT_TOO_MANY_LINES" });
  } else {
    const lines = [];
    source.lines.forEach((line, index) => {
      const normalized = normalizeLine(line, index);
      if (normalized.ok) lines.push(normalized.line);
      else errors.push(...normalized.errors);
    });
    if (!errors.length) {
      return {
        ok: true,
        input: { currency: currency.currency, rounding, lines },
      };
    }
  }

  return { ok: false, errors };
}

export function computeAmount({ value, basis, ratePct, currency }) {
  const divisor = currencyDivisor(currency.toLowerCase());
  const amount = Math.round(value * divisor);
  const rate = ratePct / 100;

  if (basis === "ttc") {
    const ht = Math.round(amount / (1 + rate));
    return { currency, divisor, ht, vat: amount - ht, ttc: amount };
  }
  const vat = Math.round(amount * rate);
  return { currency, divisor, ht: amount, vat, ttc: amount + vat };
}

function rateKey(ratePct) {
  return ratePct.toFixed(2);
}

export function computeInvoice({ lines, rounding, currency }) {
  const divisor = currencyDivisor(currency.toLowerCase());
  const toMinor = (value) => value * divisor;

  const computed = lines.map((line, index) => {
    const gross = toMinor(line.quantity * line.unitPrice);
    const rate = line.ratePct / 100;
    const rawHt = line.basis === "ttc" ? gross / (1 + rate) : gross;
    const rawVat = rawHt * rate;
    return {
      index,
      label: line.label,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      basis: line.basis,
      ratePct: line.ratePct,
      rawHt,
      rawVat,
    };
  });

  const rateMap = new Map();
  for (const line of computed) {
    const key = rateKey(line.ratePct);
    const entry = rateMap.get(key) || {
      ratePct: line.ratePct,
      rawHt: 0,
      rawVat: 0,
    };
    entry.rawHt += line.rawHt;
    entry.rawVat += line.rawVat;
    rateMap.set(key, entry);
  }

  const rates = [...rateMap.values()]
    .sort((a, b) => b.ratePct - a.ratePct)
    .map((entry) => {
      const ht =
        rounding === "total"
          ? Math.round(entry.rawHt)
          : sumRounded(computed, entry.ratePct, "ht");
      const vat =
        rounding === "total"
          ? Math.round(entry.rawVat)
          : sumRounded(computed, entry.ratePct, "vat");
      return { ratePct: entry.ratePct, ht, vat, ttc: ht + vat };
    });

  const outputLines = computed.map((line) => {
    if (rounding === "total") {
      const ht = Math.round(line.rawHt);
      const vat = Math.round(line.rawVat);
      return {
        index: line.index,
        label: line.label,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        basis: line.basis,
        ratePct: line.ratePct,
        ht,
        vat,
        ttc: ht + vat,
      };
    }
    return {
      index: line.index,
      label: line.label,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      basis: line.basis,
      ratePct: line.ratePct,
      ht: Math.round(line.rawHt),
      vat: Math.round(line.rawVat),
      ttc: Math.round(line.rawHt) + Math.round(line.rawVat),
    };
  });

  const totals = rates.reduce(
    (acc, rate) => ({
      ht: acc.ht + rate.ht,
      vat: acc.vat + rate.vat,
      ttc: acc.ttc + rate.ttc,
    }),
    { ht: 0, vat: 0, ttc: 0 },
  );

  return {
    currency,
    divisor,
    rounding,
    lines: outputLines,
    rates,
    totals,
    count: outputLines.length,
  };
}

function sumRounded(computed, ratePct, field) {
  let total = 0;
  for (const line of computed) {
    if (rateKey(line.ratePct) !== rateKey(ratePct)) continue;
    total += field === "ht" ? Math.round(line.rawHt) : Math.round(line.rawVat);
  }
  return total;
}

export function calculateVat(raw) {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  if (Array.isArray(source.lines)) {
    const normalized = normalizeInvoiceInput(source);
    if (!normalized.ok) return { ok: false, mode: "invoice", errors: normalized.errors };
    return {
      ok: true,
      mode: "invoice",
      result: computeInvoice(normalized.input),
    };
  }
  const normalized = normalizeAmountInput(source);
  if (!normalized.ok) return { ok: false, mode: "amount", errors: normalized.errors };
  return {
    ok: true,
    mode: "amount",
    result: computeAmount(normalized.input),
  };
}

const UNSAFE_CELL = /^[=+\-@\t\r]/;

function csvCell(value) {
  const text = String(value ?? "");
  const guarded = UNSAFE_CELL.test(text) ? `'${text}` : text;
  return `"${guarded.replace(/"/g, '""')}"`;
}

function decimalAmount(minor, currency) {
  const decimals = currencyDecimals(currency.toLowerCase());
  return (minor / currencyDivisor(currency.toLowerCase())).toFixed(decimals);
}

export function buildVatCsv(result, { separator = ";" } = {}) {
  const lines = [
    ["label", "quantity", "unit_price", "basis", "rate_pct", "ht", "vat", "ttc"],
  ];
  for (const line of result.lines) {
    lines.push([
      line.label || `Ligne ${line.index + 1}`,
      String(line.quantity),
      decimalAmount(Math.round(line.unitPrice * result.divisor), result.currency),
      line.basis,
      String(line.ratePct),
      decimalAmount(line.ht, result.currency),
      decimalAmount(line.vat, result.currency),
      decimalAmount(line.ttc, result.currency),
    ]);
  }
  lines.push([]);
  lines.push(["rate_pct", "ht", "vat", "ttc"]);
  for (const rate of result.rates) {
    lines.push([
      String(rate.ratePct),
      decimalAmount(rate.ht, result.currency),
      decimalAmount(rate.vat, result.currency),
      decimalAmount(rate.ttc, result.currency),
    ]);
  }
  lines.push([
    "TOTAL",
    "",
    "",
    "",
    "",
    decimalAmount(result.totals.ht, result.currency),
    decimalAmount(result.totals.vat, result.currency),
    decimalAmount(result.totals.ttc, result.currency),
  ]);

  return (
    "\uFEFF" +
    lines.map((row) => row.map(csvCell).join(separator)).join("\r\n") +
    "\r\n"
  );
}
