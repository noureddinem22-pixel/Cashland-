// Single source of truth for the routes that exist in several languages.
// Adding a translated route means adding one line here: the sitemap hreflang,
// the audit script and the tests all read this table.

// A content locale describes the language a page is written in; the UI switcher
// describes the language of the chrome. Every content locale here is also a UI
// locale (fr/en/es/pt/ar, plus dz for the interface), so a visitor is never
// offered an interface the catalogue cannot render.
export const CONTENT_LOCALES = Object.freeze(["fr", "en", "es", "pt", "ar"]);

export const TRANSLATED_ROUTES = Object.freeze([
  {
    fr: "/audit-finalisation",
    es: "/es/auditoria-finalizacion",
    pt: "/pt/auditoria-finalizacao",
  },
  { fr: "/aura-capital", es: "/es/aura-capital", pt: "/pt/aura-capital" },
  { fr: "/centre-unifie", es: "/es/centro-unificado", pt: "/pt/centro-unificado" },
  { fr: "/commerce-guardian", es: "/es/commerce-guardian", pt: "/pt/commerce-guardian" },
  {
    fr: "/construire-one-universe",
    es: "/es/construir-one-universe",
    pt: "/pt/construir-one-universe",
  },
  {
    fr: "/dev-technique-total",
    es: "/es/desarrollo-tecnico-total",
    pt: "/pt/desenvolvimento-tecnico-total",
  },
  {
    fr: "/developpement-integral",
    es: "/es/desarrollo-integral",
    pt: "/pt/desenvolvimento-integral",
  },
  {
    fr: "/developpement-total-affiliation",
    es: "/es/desarrollo-total-afiliacion",
    pt: "/pt/desenvolvimento-total-afiliacao",
  },
  {
    fr: "/developper-revenus",
    es: "/es/desarrollar-ingresos",
    pt: "/pt/desenvolver-receitas",
  },
  {
    fr: "/excellence-ingenierie",
    es: "/es/excelencia-ingenieria",
    pt: "/pt/excelencia-engenharia",
  },
  {
    fr: "/finition-experte",
    es: "/es/acabado-experto",
    pt: "/pt/acabamento-especialista",
  },
  { fr: "/finition-totale", es: "/es/acabado-total", pt: "/pt/acabamento-total" },
  { fr: "/flux-financier", es: "/es/flujo-financiero", pt: "/pt/fluxo-financeiro" },
  {
    fr: "/flux-one-universe",
    es: "/es/flujo-one-universe",
    pt: "/pt/fluxo-one-universe",
  },
  {
    fr: "/full-development",
    es: "/es/desarrollo-completo",
    pt: "/pt/desenvolvimento-completo",
  },
  {
    fr: "/gabarit-rapport-projet",
    es: "/es/plantilla-informe-proyecto",
    pt: "/pt/modelo-relatorio-projeto",
  },
  { fr: "/guides", en: "/en/guides", es: "/es/guides" },
  {
    fr: "/global-money-making",
    es: "/es/tecnologia-global-ingresos",
    pt: "/pt/tecnologia-global-receitas",
  },
  {
    fr: "/infrastructure-revenus",
    es: "/es/infraestructura-ingresos",
    pt: "/pt/infraestrutura-receitas",
  },
  { fr: "/ingenierie-globale", es: "/es/ingenieria-global", pt: "/pt/engenharia-global" },
  { fr: "/ingenierie-totale", es: "/es/ingenieria-total", pt: "/pt/engenharia-total" },
  {
    fr: "/master-engineering-mission",
    es: "/es/mision-ingenieria-maestra",
    pt: "/pt/missao-engenharia-mestre",
  },
  {
    fr: "/moteur-revenus-global",
    es: "/es/motor-global-ingresos",
    pt: "/pt/motor-global-receitas",
  },
  { fr: "/nexus-repair-ai", es: "/es/nexus-repair-ai", pt: "/pt/nexus-repair-ai" },
  {
    fr: "/organisation-totale",
    es: "/es/organizacion-total",
    pt: "/pt/organizacao-total",
  },
  // The money page is the only cluster with a translated copy per market and no
  // language switcher entry for the UI: pricing copy exists in
  // fr/en/es/pt/ar, so every market that can be charged has an indexable URL
  // instead of a page that only existed behind a cookie.
  {
    fr: "/pricing",
    en: "/en/pricing",
    es: "/es/precios",
    pt: "/pt/precos",
    ar: "/ar/tarifs",
  },
  {
    fr: "/plateforme-one-universe",
    es: "/es/plataforma-one-universe",
    pt: "/pt/plataforma-one-universe",
  },
  { fr: "/prompt-maitre", es: "/es/prompt-maestro", pt: "/pt/prompt-mestre" },
  {
    fr: "/revenus-international",
    es: "/es/ingresos-internacionales",
    pt: "/pt/receitas-internacionais",
  },
  { fr: "/services", es: "/es/servicios", pt: "/pt/servicos" },
  {
    fr: "/revue-experte-finale",
    es: "/es/revision-experta-final",
    pt: "/pt/revisao-especialista-final",
  },
  {
    fr: "/schema-architecture",
    es: "/es/esquema-arquitectura",
    pt: "/pt/esquema-arquitetura",
  },
  {
    fr: "/structure-one-universe",
    es: "/es/estructura-one-universe",
    pt: "/pt/estrutura-one-universe",
  },
  { fr: "/systeme-revenus", es: "/es/sistema-ingresos", pt: "/pt/sistema-receitas" },
  {
    fr: "/systemes-ia-commercialisation",
    es: "/es/sistemas-ia-comercializacion",
    pt: "/pt/sistemas-ia-comercializacao",
  },
  {
    fr: "/systemes-mise-en-oeuvre",
    es: "/es/sistemas-implementacion",
    pt: "/pt/sistemas-implementacao",
  },
  {
    fr: "/tarifs-commerce-guardian",
    es: "/es/precios-commerce-guardian",
    pt: "/pt/precos-commerce-guardian",
  },
  {
    fr: "/trust-passport",
    es: "/es/pasaporte-confianza",
    pt: "/pt/passaporte-confianca",
  },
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
