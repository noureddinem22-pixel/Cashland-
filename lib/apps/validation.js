export class AppInputError extends Error {
  constructor(message, code = "INVALID_INPUT", status = 400) {
    super(message);
    this.name = "AppInputError";
    this.code = code;
    this.status = status;
  }
}

export function clampNumber(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function round2(value) {
  return Math.round(value * 100) / 100;
}

export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function asString(value, { name, max = 2000, required = true, fallback = "" } = {}) {
  if (value === undefined || value === null || value === "") {
    if (required) throw new AppInputError(`Le champ « ${name} » est requis.`);
    return fallback;
  }
  if (typeof value !== "string") {
    throw new AppInputError(`Le champ « ${name} » doit être du texte.`);
  }
  const trimmed = value.trim();
  if (required && !trimmed) {
    throw new AppInputError(`Le champ « ${name} » est requis.`);
  }
  if (trimmed.length > max) {
    throw new AppInputError(`Le champ « ${name} » dépasse ${max} caractères.`);
  }
  return trimmed;
}

export function asNumber(
  value,
  { name, min = -Infinity, max = Infinity, required = true, fallback = 0, integer = false } = {},
) {
  if (value === undefined || value === null || value === "") {
    if (required) throw new AppInputError(`Le champ « ${name} » est requis.`);
    return fallback;
  }
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    throw new AppInputError(`Le champ « ${name} » doit être un nombre.`);
  }
  if (integer && !Number.isInteger(parsed)) {
    throw new AppInputError(`Le champ « ${name} » doit être un entier.`);
  }
  if (parsed < min || parsed > max) {
    throw new AppInputError(`Le champ « ${name} » doit être compris entre ${min} et ${max}.`);
  }
  return parsed;
}

export function asEnum(value, allowed, { name, fallback } = {}) {
  const candidate = typeof value === "string" ? value.trim() : value;
  if (allowed.includes(candidate)) return candidate;
  if (fallback !== undefined) return fallback;
  throw new AppInputError(
    `Le champ « ${name} » doit être l'une des valeurs : ${allowed.join(", ")}.`,
  );
}

export function asList(value, { name, max = 200, min = 0, fallback = [] } = {}) {
  if (value === undefined || value === null || value === "") {
    if (min > 0) throw new AppInputError(`Le champ « ${name} » est requis.`);
    return fallback;
  }
  let parsed = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      throw new AppInputError(`Le champ « ${name} » doit être un tableau JSON valide.`);
    }
  }
  if (!Array.isArray(parsed)) {
    throw new AppInputError(`Le champ « ${name} » doit être un tableau.`);
  }
  if (parsed.length < min) {
    throw new AppInputError(`Le champ « ${name} » doit contenir au moins ${min} élément(s).`);
  }
  if (parsed.length > max) {
    throw new AppInputError(`Le champ « ${name} » ne peut pas dépasser ${max} éléments.`);
  }
  return parsed;
}

export function asObject(value, { name, fallback = {} } = {}) {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    } catch {
      // fall through to the typed error below
    }
  }
  if (value && typeof value === "object" && !Array.isArray(value)) return value;
  throw new AppInputError(`Le champ « ${name} » doit être un objet JSON.`);
}

export function requireOneOf(value, allowed, { name } = {}) {
  if (!allowed.includes(value)) {
    throw new AppInputError(`Valeur inconnue pour « ${name} » : ${String(value)}.`);
  }
  return value;
}
