export const REPLY_LOCALES = Object.freeze(["fr", "en", "ar", "dz", "es", "pt"]);

// Labels are French on purpose: they are injected into a French prompt contract.
export const REPLY_LANGUAGE_LABELS = Object.freeze({
  fr: "français",
  en: "anglais",
  ar: "arabe standard",
  dz: "darija algérienne",
  es: "espagnol",
  pt: "portugais",
});

export function normalizeReplyLocale(value) {
  const tag = String(value || "")
    .trim()
    .toLowerCase();
  if (!tag) return "";
  const base = tag.split(/[-_]/)[0];
  return REPLY_LOCALES.includes(base) ? base : "";
}

// The language of the page a visitor reads wins over the interface cookie:
// someone on an /es page asked for Spanish content, whatever the UI says.
// A French page keeps the explicit interface choice, because fr/en/ar/dz are
// the only locales a visitor can actually pick today.
export function resolveReplyLocale({ pathLocale, uiLocale } = {}) {
  const path = normalizeReplyLocale(pathLocale);
  const ui = normalizeReplyLocale(uiLocale);
  if (path && path !== "fr") return path;
  return ui || path || "fr";
}
