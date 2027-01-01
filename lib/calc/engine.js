import { currencyDivisor } from "../billing/format.js";
import { normalizeCurrency } from "../billing/pricing.js";

// A calculator is a declarative spec: fields in, pure compute, declared outputs.
// The engine owns parsing, range checks, minor-unit conversion and rounding, so
// every tool in /lib/calc/specs.js stays a few lines of real arithmetic and
// nothing here touches the network, the clock or the disk.
export const CALC_FIELD_TYPES = Object.freeze([
  "money",
  "percent",
  "integer",
  "decimal",
]);

export function toCalcNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const text = String(value)
    .trim()
    .replace(/\s/g, "")
    .replace(",", ".");
  if (text === "") return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function readField(field, input, divisor, values, errors) {
  const raw = input[field.key] === undefined ? field.default : input[field.key];
  const number = toCalcNumber(raw);
  if (number === null) {
    errors.push({ field: field.key, code: "INVALID_NUMBER" });
    return;
  }
  const min = field.min === undefined ? 0 : field.min;
  const max = field.max === undefined ? Number.MAX_SAFE_INTEGER : field.max;
  if (number < min || number > max) {
    errors.push({ field: field.key, code: "OUT_OF_RANGE" });
    return;
  }
  if (field.type === "integer") values[field.key] = Math.round(number);
  else if (field.type === "percent" || field.type === "decimal") {
    values[field.key] = number;
  } else values[field.key] = Math.round(number * divisor);
}

export function calculateCalc(spec, input = {}) {
  const currency = normalizeCurrency(input.currency || spec.defaultCurrency || "EUR");
  const divisor = currencyDivisor(currency);
  const errors = [];
  const values = {};

  for (const field of spec.fields) readField(field, input, divisor, values, errors);
  if (errors.length) {
    return { ok: false, currency, divisor, errors, outputs: {}, flags: [] };
  }

  const computed = spec.compute({ ...values, currency, divisor }) || {};
  const rawOutputs = computed.outputs || {};
  const outputs = {};

  for (const output of spec.outputs) {
    const value = rawOutputs[output.key];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      outputs[output.key] = null;
      continue;
    }
    // "money" and "moneyFine" are already minor units; "moneyFine" carries two
    // extra decimals for amounts below one minor unit (earnings per click).
    outputs[output.key] =
      output.type === "money" || output.type === "moneyFine"
        ? Math.round(value)
        : Math.round(value * 100) / 100;
  }

  return {
    ok: true,
    currency,
    divisor,
    inputs: values,
    outputs,
    flags: Array.isArray(computed.flags) ? computed.flags : [],
  };
}

export function formatCalcValue(value, output, currency, locale = "fr") {
  if (value === null || value === undefined) return "—";
  if (output.type === "percent") {
    const text = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
    return `${text} %`;
  }
  if (output.type === "integer" || output.type === "decimal") {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  }
  const divisor = currencyDivisor(currency);
  const decimals = String(divisor).length - 1;
  const fine = output.type === "moneyFine";
  const major = fine ? value / divisor / 100 : value / divisor;
  const digits = fine ? decimals + 2 : decimals;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(major);
}
