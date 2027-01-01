export const DEFAULT_LOCALE = "fr";
export const SUPPORTED_LOCALES = Object.freeze(["fr", "en", "es", "pt", "ar", "dz"]);
export const LOCALE_COOKIE = "dahka_locale";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function normalizeLocale(value) {
  const tag = String(value || "")
    .trim()
    .toLowerCase();
  if (!tag) return DEFAULT_LOCALE;
  const base = tag.split(/[-_]/)[0];
  return SUPPORTED_LOCALES.includes(base) ? base : DEFAULT_LOCALE;
}

export function localeCookie(locale, { secure = false } = {}) {
  const parts = [
    `${LOCALE_COOKIE}=${normalizeLocale(locale)}`,
    "Path=/",
    `Max-Age=${LOCALE_COOKIE_MAX_AGE}`,
    "SameSite=Lax",
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

// The write lives outside the component so React's compiler rules do not treat
// `document.cookie` as a mutation of a value owned by the render scope.
export function applyLocaleCookie(locale) {
  if (typeof document === "undefined") return;
  const secure = typeof window !== "undefined" && window.location.protocol === "https:";
  document.cookie = localeCookie(locale, { secure });
}

export function getLocaleDirection(locale) {
  const normalized = normalizeLocale(locale);
  return normalized === "ar" || normalized === "dz" ? "rtl" : "ltr";
}

// WCAG 2.5.3 (Label in Name): a control's accessible name must contain its
// visible text, otherwise voice control cannot say what the user sees. The
// short badge stays visible, the full language name is appended when it does
// not already contain it.
export function localeButtonLabel(visible, name) {
  const badge = String(visible || "").trim();
  const full = String(name || "").trim();
  if (!full) return badge;
  if (!badge) return full;
  return full.includes(badge) ? full : `${badge} — ${full}`;
}
