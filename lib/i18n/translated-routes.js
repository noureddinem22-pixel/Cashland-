// Single source of truth for the routes that exist in several languages.
// Adding a translated route means adding one line here: the sitemap hreflang,
// the audit script and the tests all read this table.

// `ar` is a content locale only: the UI catalogue already ships Arabic copy
// (fr/en/ar/dz), so an Arabic page can be fully Arabic instead of mixing
// languages. It is deliberately absent from SUPPORTED_LOCALES: that list is the
// UI switcher, and it never offers a locale the whole interface cannot render.
export const CONTENT_LOCALES = Object.freeze(["fr", "en", "es", "pt", "ar"]);

export const TRANSLATED_ROUTES = Object.freeze([
  { fr: "/aura-capital", es: "/es/aura-capital", pt: "/pt/aura-capital" },
  { fr: "/commerce-guardian", es: "/es/commerce-guardian", pt: "/pt/commerce-guardian" },
  { fr: "/flux-financier", es: "/es/flujo-financiero", pt: "/pt/fluxo-financeiro" },
  { fr: "/guides", en: "/en/guides", es: "/es/guides" },
  { fr: "/moteur-revenus-global", es: "/es/motor-global-ingresos", pt: "/pt/motor-global-receitas" },
  { fr: "/nexus-repair-ai", es: "/es/nexus-repair-ai", pt: "/pt/nexus-repair-ai" },
  // The money page is the only cluster with a translated copy per market and no
  // language switcher entry for the UI: pricing copy exists in
  // fr/en/es/pt/ar, so every market that can be charged has an indexable URL
  // instead of a page that only existed behind a cookie.
  { fr: "/pricing", en: "/en/pricing", es: "/es/precios", pt: "/pt/precos", ar: "/ar/tarifs" },
  { fr: "/revenus-international", es: "/es/ingresos-internacionales", pt: "/pt/receitas-internacionais" },
  { fr: "/services", es: "/es/servicios", pt: "/pt/servicos" },
  { fr: "/systeme-revenus", es: "/es/sistema-ingresos", pt: "/pt/sistema-receitas" },
  { fr: "/tarifs-commerce-guardian", es: "/es/precios-commerce-guardian", pt: "/pt/precos-commerce-guardian" },
  { fr: "/trust-passport", es: "/es/pasaporte-confianza", pt: "/pt/passaporte-confianca" },
]);

const CLUSTER_BY_PATH = new Map();
for (const cluster of TRANSLATED_ROUTES) {
  for (const lang of Object.keys(cluster)) {
    CLUSTER_BY_PATH.set(cluster[lang], cluster);
  }
}

export function normalizePath(value) {
  const raw = String(value || "").trim();
  if (!raw) return "/";
  const withoutQuery = raw.split("#")[0].split("?")[0];
  const prefixed = withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
  if (prefixed.length > 1 && prefixed.endsWith("/")) return prefixed.slice(0, -1);
  return prefixed;
}

export function getTranslatedCluster(path) {
  return CLUSTER_BY_PATH.get(normalizePath(path)) || null;
}

/**
 * Resolves the locale actually served by a path. Falls back to the French
 * default so an unknown route never claims to be a translation it is not.
 */
export function resolvePathLocale(pathname) {
  const path = normalizePath(pathname);
  const cluster = getTranslatedCluster(path);
  if (cluster) {
    for (const [lang, value] of Object.entries(cluster)) {
      if (value === path) return lang;
    }
  }
  for (const prefix of ["es", "pt", "en", "ar"]) {
    if (path === `/${prefix}` || path.startsWith(`/${prefix}/`)) return prefix;
  }
  return "fr";
}

/**
 * Indexable URL of a page for a content locale, e.g. the Arabic money page is
 * `/ar/tarifs` while French stays `/pricing`. Falls back to the French path so
 * a canonical never points at a translation that does not exist.
 */
export function localizedPath(path, locale) {
  const cluster = getTranslatedCluster(path);
  if (!cluster) return normalizePath(path);
  return cluster[locale] || cluster.fr;
}

/**
 * hreflang map for one translated route. Relative values suit Next metadata
 * (resolved against metadataBase); `absolute` is required by sitemap XML.
 */
export function hreflangLanguages(path, { siteUrl = "", absolute = false } = {}) {
  const cluster = getTranslatedCluster(path);
  if (!cluster) return null;
  const prefix = absolute && siteUrl ? String(siteUrl).replace(/\/+$/, "") : "";
  const languages = {};
  for (const [lang, value] of Object.entries(cluster)) {
    languages[lang] = `${prefix}${value}`;
  }
  languages["x-default"] = `${prefix}${cluster.fr}`;
  return languages;
}

export function canonicalPath(path) {
  const cluster = getTranslatedCluster(path);
  if (!cluster) return normalizePath(path);
  const locale = resolvePathLocale(path);
  return cluster[locale] || cluster.fr;
}
