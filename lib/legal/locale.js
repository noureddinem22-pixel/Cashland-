import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  SUPPORTED_LOCALES,
  getLocaleDirection,
} from "../i18n/locales.js";
import { LEGAL_COPY_LOCALES } from "./messages.js";

function readCookie(requestCookies, name) {
  if (!requestCookies) return "";
  if (typeof requestCookies.get === "function") {
    const entry = requestCookies.get(name);
    return typeof entry === "string" ? entry : entry?.value || "";
  }
  if (typeof requestCookies === "string") {
    const match = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(requestCookies);
    return match?.[1] || "";
  }
  return typeof requestCookies[name] === "string" ? requestCookies[name] : "";
}

function readHeader(requestHeaders, name) {
  if (!requestHeaders) return "";
  if (typeof requestHeaders.get === "function") {
    return requestHeaders.get(name) || "";
  }
  const key = Object.keys(requestHeaders).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase(),
  );
  return key ? String(requestHeaders[key] ?? "") : "";
}

export function normalizeLegalLocale(value) {
  const base = String(value || "")
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];
  return SUPPORTED_LOCALES.includes(base) ? base : null;
}

export function resolveLegalLocale(requestCookies, requestHeaders) {
  const stored = normalizeLegalLocale(readCookie(requestCookies, LOCALE_COOKIE));
  if (stored) return stored;

  const accept = readHeader(requestHeaders, "accept-language");
  const primary = accept.split(",")[0].trim().toLowerCase().split(/[-_;]/)[0];
  if (primary === "en") return "en";
  if (primary === "ar") return "ar";
  return DEFAULT_LOCALE;
}

export function legalHtmlLang(locale) {
  const normalized = normalizeLegalLocale(locale) || DEFAULT_LOCALE;
  // Spanish and Portuguese interfaces read French legal text: labelling it
  // `lang="es"` would make a screen reader mispronounce it.
  if (!LEGAL_COPY_LOCALES.includes(normalized)) return DEFAULT_LOCALE;
  return normalized === "dz" ? "ar-DZ" : normalized;
}

export function legalDirection(locale) {
  return getLocaleDirection(normalizeLegalLocale(locale) || DEFAULT_LOCALE);
}
