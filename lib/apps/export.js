import { AppInputError } from "./validation.js";
import { getApp } from "./registry.js";

const FORMATS = new Set(["json", "csv"]);
const MAX_ROWS = 10000;

function csvCell(value) {
  const text = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function flatten(value, path, rows) {
  if (rows.length >= MAX_ROWS) return;
  if (value === null || value === undefined) {
    rows.push([path, ""]);
    return;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      rows.push([path, "[]"]);
      return;
    }
    value.forEach((item, index) => flatten(item, `${path}[${index}]`, rows));
    return;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value);
    if (entries.length === 0) {
      rows.push([path, "{}"]);
      return;
    }
    for (const [key, child] of entries) {
      flatten(child, path ? `${path}.${key}` : key, rows);
    }
    return;
  }
  rows.push([path, String(value)]);
}

function toCsv(result) {
  const rows = [];
  flatten(result, "", rows);
  if (rows.length >= MAX_ROWS) rows.push(["_truncated", "true"]);
  const lines = ['"champ","valeur"'];
  for (const [path, value] of rows) {
    lines.push(`${csvCell(path)},${csvCell(value)}`);
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

function toDate(value) {
  if (value instanceof Date) return value;
  return new Date(value ?? Date.now());
}

function stamp(value) {
  const date = toDate(value);
  const pad = (number) => String(number).padStart(2, "0");
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    "-",
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
  ].join("");
}

export function buildExport({ app, input = {}, result, format = "json", now } = {}) {
  const entry = getApp(app);
  if (!entry) {
    throw new AppInputError("Application inconnue.", "UNKNOWN_APP", 404);
  }
  const normalizedFormat = String(format ?? "json")
    .trim()
    .toLowerCase();
  if (!FORMATS.has(normalizedFormat)) {
    throw new AppInputError("Format d'export inconnu.", "UNKNOWN_FORMAT", 400);
  }
  if (result === undefined) {
    throw new AppInputError("Résultat manquant.", "MISSING_RESULT", 400);
  }

  const generatedAt = toDate(now).toISOString();
  const filename = `dahka-${entry.slug}-${stamp(now)}.${normalizedFormat}`;
  if (normalizedFormat === "csv") {
    return {
      filename,
      contentType: "text/csv; charset=utf-8",
      body: toCsv(result),
    };
  }

  return {
    filename,
    contentType: "application/json; charset=utf-8",
    body: JSON.stringify(
      { app: entry.slug, action: entry.action, generatedAt, input, result },
      null,
      2,
    ),
  };
}
