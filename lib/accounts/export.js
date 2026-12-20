import { currencyDecimals, currencyDivisor } from "../billing/format.js";

const COLUMNS = [
  "invoice_number",
  "issued_at",
  "fiscal_year",
  "sequence",
  "provider",
  "provider_invoice_id",
  "status",
  "currency",
  "amount_paid",
  "amount_due",
  "customer_id",
  "recorded_at",
];

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function centsToDecimal(value, currency = "eur") {
  if (value === null || value === undefined || value === "") return "";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "";
  const code = String(currency || "eur").toLowerCase();
  return (amount / currencyDivisor(code)).toFixed(currencyDecimals(code));
}

function isoDate(value) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function cell(value, separator) {
  let text = value === null || value === undefined ? "" : String(value);
  if (FORMULA_PREFIX.test(text)) text = `'${text}`;
  if (text.includes(separator) || text.includes('"') || /[\r\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

export function toInvoiceCsv(rows, { separator = ",", eol = "\n" } = {}) {
  const lines = [COLUMNS.join(separator)];
  for (const row of rows ?? []) {
    const values = [
      row.invoice_number,
      isoDate(row.issued_at),
      row.fiscal_year,
      row.sequence,
      row.provider,
      row.provider_invoice_id,
      row.status,
      row.currency,
      centsToDecimal(row.amount_paid, row.currency),
      centsToDecimal(row.amount_due, row.currency),
      row.customer_id,
      isoDate(row.recorded_at),
    ];
    lines.push(values.map((value) => cell(value, separator)).join(separator));
  }
  return `${lines.join(eol)}${eol}`;
}
