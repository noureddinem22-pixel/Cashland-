// Spanish and Portuguese are content locales: the translated marketing pages
// carry their own copy, but the UI catalogue only ships fr/en/ar/dz. The only
// string the root layout renders outside a page is the skip link, so it is the
// only one that needs a label here.
const CONTENT_LOCALE_LABELS = Object.freeze({
  es: "Ir al contenido principal",
  pt: "Ir para o conteúdo principal",
});

export const OG_LOCALES = Object.freeze({
  fr: "fr_FR",
  en: "en_US",
  ar: "ar_SA",
  dz: "ar_DZ",
  es: "es_ES",
  pt: "pt_PT",
});

export const HTML_LANG = Object.freeze({
  fr: "fr",
  en: "en",
  ar: "ar",
  dz: "ar-DZ",
  es: "es",
  pt: "pt",
});

export function skipToContentLabel(locale, messages) {
  return CONTENT_LOCALE_LABELS[locale] || messages.a11y.skipToContent;
}

export function htmlLang(locale) {
  return HTML_LANG[locale] || HTML_LANG.fr;
}

export function ogLocale(locale) {
  return OG_LOCALES[locale] || OG_LOCALES.fr;
}
