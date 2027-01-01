import { getLegalConfig } from "../lib/legal/config.js";
import { MARKETING_PAGES } from "../lib/marketing/pages.js";
import { APP_SLUGS } from "../lib/apps/registry.js";
import { GUIDE_SLUGS } from "../lib/guides/articles.js";
import { GUIDE_ARTICLES_EN } from "../lib/guides/articles-en.js";
import { GUIDE_ARTICLES_ES } from "../lib/guides/articles-es.js";
import { hreflangLanguages } from "../lib/i18n/translated-routes.js";
import { resolveSitemapLastModified } from "../lib/seo/sitemap.js";
import { getSiteUrl } from "../lib/site.js";

export const dynamic = "force-dynamic";

const PUBLIC_ROUTES = Object.freeze([
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/pricing", priority: 0.9, changeFrequency: "weekly" },
  // Localized money pages: they existed behind a cookie before, so the markets
  // with the highest revenue per user had no URL a search engine could index.
  { path: "/en/pricing", priority: 0.85, changeFrequency: "weekly" },
  { path: "/es/precios", priority: 0.85, changeFrequency: "weekly" },
  { path: "/pt/precos", priority: 0.85, changeFrequency: "weekly" },
  { path: "/ar/tarifs", priority: 0.85, changeFrequency: "weekly" },
  { path: "/services", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/servicios", priority: 0.8, changeFrequency: "monthly" },
  { path: "/pt/servicos", priority: 0.8, changeFrequency: "monthly" },
  { path: "/commerce-guardian", priority: 0.9, changeFrequency: "monthly" },
  { path: "/guides", priority: 0.7, changeFrequency: "monthly" },
  { path: "/checklist-catalogue", priority: 0.8, changeFrequency: "monthly" },
  { path: "/partenaires", priority: 0.7, changeFrequency: "monthly" },
  ...GUIDE_SLUGS.map((slug) => ({
    path: `/guides/${slug}`,
    priority: 0.7,
    changeFrequency: "monthly",
    alternates: {
      languages: {
        fr: `${getSiteUrl()}/guides/${slug}`,
        en: `${getSiteUrl()}/en/guides/${GUIDE_ARTICLES_EN.find((a) => a.frSlug === slug)?.slug}`,
        es: `${getSiteUrl()}/es/guides/${GUIDE_ARTICLES_ES.find((a) => a.frSlug === slug)?.slug}`,
      },
    },
  })),
  { path: "/en/guides", priority: 0.7, changeFrequency: "monthly" },
  ...GUIDE_ARTICLES_EN.map((article) => ({
    path: `/en/guides/${article.slug}`,
    priority: 0.7,
    changeFrequency: "monthly",
    alternates: {
      languages: {
        fr: `${getSiteUrl()}/guides/${article.frSlug}`,
        en: `${getSiteUrl()}/en/guides/${article.slug}`,
        es: `${getSiteUrl()}/es/guides/${GUIDE_ARTICLES_ES.find((a) => a.frSlug === article.frSlug)?.slug}`,
      },
    },
  })),
  { path: "/es/guides", priority: 0.7, changeFrequency: "monthly" },
  ...GUIDE_ARTICLES_ES.map((article) => ({
    path: `/es/guides/${article.slug}`,
    priority: 0.7,
    changeFrequency: "monthly",
    alternates: {
      languages: {
        fr: `${getSiteUrl()}/guides/${article.frSlug}`,
        en: `${getSiteUrl()}/en/guides/${GUIDE_ARTICLES_EN.find((a) => a.frSlug === article.frSlug)?.slug}`,
        es: `${getSiteUrl()}/es/guides/${article.slug}`,
      },
    },
  })),
  { path: "/es/commerce-guardian", priority: 0.9, changeFrequency: "monthly" },
  { path: "/pt/commerce-guardian", priority: 0.9, changeFrequency: "monthly" },
  { path: "/es/precios-commerce-guardian", priority: 0.8, changeFrequency: "monthly" },
  { path: "/pt/precos-commerce-guardian", priority: 0.8, changeFrequency: "monthly" },
  { path: "/tarifs-commerce-guardian", priority: 0.8, changeFrequency: "monthly" },
  { path: "/reviewpulse", priority: 0.8, changeFrequency: "monthly" },
  { path: "/outils", priority: 0.9, changeFrequency: "monthly" },
  { path: "/marge", priority: 0.8, changeFrequency: "monthly" },
  { path: "/tva", priority: 0.8, changeFrequency: "monthly" },
  { path: "/roas", priority: 0.8, changeFrequency: "monthly" },
  { path: "/nexus-business-ai", priority: 0.8, changeFrequency: "monthly" },
  { path: "/nexus-repair-ai", priority: 0.8, changeFrequency: "monthly" },
  { path: "/prix-de-vente", priority: 0.8, changeFrequency: "monthly" },
  { path: "/cod", priority: 0.8, changeFrequency: "monthly" },
  { path: "/commission-affiliation", priority: 0.8, changeFrequency: "monthly" },
  { path: "/objectif-ca", priority: 0.8, changeFrequency: "monthly" },
  { path: "/cac-ltv", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/nexus-repair-ai", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/nexus-repair-ai", priority: 0.7, changeFrequency: "monthly" },
  { path: "/proofflow", priority: 0.8, changeFrequency: "monthly" },
  { path: "/entreprises", priority: 0.8, changeFrequency: "monthly" },
  { path: "/badge-dahka-score", priority: 0.8, changeFrequency: "monthly" },
  { path: "/dahka-exchange", priority: 0.8, changeFrequency: "monthly" },
  { path: "/affiliation", priority: 0.7, changeFrequency: "monthly" },
  { path: "/generer-fonds", priority: 0.7, changeFrequency: "monthly" },
  { path: "/dahka-ai", priority: 0.8, changeFrequency: "monthly" },
  { path: "/systeme-revenus", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/sistema-ingresos", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/sistema-receitas", priority: 0.7, changeFrequency: "monthly" },
  { path: "/trust-passport", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/pasaporte-confianza", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/passaporte-confianca", priority: 0.7, changeFrequency: "monthly" },
  { path: "/flux-financier", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/flujo-financiero", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/fluxo-financeiro", priority: 0.7, changeFrequency: "monthly" },
  { path: "/revenus-international", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/ingresos-internacionales", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/receitas-internacionais", priority: 0.7, changeFrequency: "monthly" },
  { path: "/infrastructure-revenus", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/infraestructura-ingresos", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/infraestrutura-receitas", priority: 0.7, changeFrequency: "monthly" },
  { path: "/global-money-making", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/tecnologia-global-ingresos", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/tecnologia-global-receitas", priority: 0.7, changeFrequency: "monthly" },
  { path: "/plateforme-one-universe", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/plataforma-one-universe", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/plataforma-one-universe", priority: 0.7, changeFrequency: "monthly" },
  { path: "/aura-capital", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/aura-capital", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/aura-capital", priority: 0.7, changeFrequency: "monthly" },
  { path: "/moteur-revenus-global", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/motor-global-ingresos", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/motor-global-receitas", priority: 0.7, changeFrequency: "monthly" },
  { path: "/systemes-mise-en-oeuvre", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/sistemas-implementacion", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/sistemas-implementacao", priority: 0.7, changeFrequency: "monthly" },
  { path: "/ingenierie-globale", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/ingenieria-global", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/engenharia-global", priority: 0.7, changeFrequency: "monthly" },
  { path: "/organisation-totale", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/organizacion-total", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/organizacao-total", priority: 0.7, changeFrequency: "monthly" },
  { path: "/construire-one-universe", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/construir-one-universe", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/construir-one-universe", priority: 0.7, changeFrequency: "monthly" },
  { path: "/centre-unifie", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/centro-unificado", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/centro-unificado", priority: 0.7, changeFrequency: "monthly" },
  { path: "/finition-experte", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/acabado-experto", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/acabamento-especialista", priority: 0.7, changeFrequency: "monthly" },
  { path: "/developpement-integral", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/desarrollo-integral", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/desenvolvimento-integral", priority: 0.7, changeFrequency: "monthly" },
  { path: "/audit-finalisation", priority: 0.8, changeFrequency: "monthly" },
  { path: "/schema-architecture", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/esquema-arquitectura", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/esquema-arquitetura", priority: 0.7, changeFrequency: "monthly" },
  { path: "/full-development", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/desarrollo-completo", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/desenvolvimento-completo", priority: 0.7, changeFrequency: "monthly" },
  { path: "/ingenierie-totale", priority: 0.8, changeFrequency: "monthly" },
  { path: "/dev-technique-total", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/desarrollo-tecnico-total", priority: 0.7, changeFrequency: "monthly" },
  {
    path: "/pt/desenvolvimento-tecnico-total",
    priority: 0.7,
    changeFrequency: "monthly",
  },
  { path: "/gabarit-rapport-projet", priority: 0.8, changeFrequency: "monthly" },
  { path: "/systemes-ia-commercialisation", priority: 0.8, changeFrequency: "monthly" },
  { path: "/developpement-total-affiliation", priority: 0.8, changeFrequency: "monthly" },
  { path: "/finition-totale", priority: 0.8, changeFrequency: "monthly" },
  { path: "/developper-revenus", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/desarrollar-ingresos", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/desenvolver-receitas", priority: 0.7, changeFrequency: "monthly" },
  { path: "/master-engineering-mission", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/mision-ingenieria-maestra", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/missao-engenharia-mestre", priority: 0.7, changeFrequency: "monthly" },
  { path: "/prompt-maitre", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/prompt-maestro", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/prompt-mestre", priority: 0.7, changeFrequency: "monthly" },
  { path: "/revue-experte-finale", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/revision-experta-final", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/revisao-especialista-final", priority: 0.7, changeFrequency: "monthly" },
  { path: "/flux-one-universe", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/flujo-one-universe", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/fluxo-one-universe", priority: 0.7, changeFrequency: "monthly" },
  { path: "/excellence-ingenierie", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/excelencia-ingenieria", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/excelencia-engenharia", priority: 0.7, changeFrequency: "monthly" },
  { path: "/es/acabado-total", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/acabamento-total", priority: 0.7, changeFrequency: "monthly" },
  { path: "/es/desarrollo-total-afiliacion", priority: 0.7, changeFrequency: "monthly" },
  {
    path: "/pt/desenvolvimento-total-afiliacao",
    priority: 0.7,
    changeFrequency: "monthly",
  },
  { path: "/es/sistemas-ia-comercializacion", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/sistemas-ia-comercializacao", priority: 0.7, changeFrequency: "monthly" },
  { path: "/es/plantilla-informe-proyecto", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/modelo-relatorio-projeto", priority: 0.7, changeFrequency: "monthly" },
  { path: "/es/ingenieria-total", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/engenharia-total", priority: 0.7, changeFrequency: "monthly" },
  { path: "/structure-one-universe", priority: 0.8, changeFrequency: "monthly" },
  { path: "/es/estructura-one-universe", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/estrutura-one-universe", priority: 0.7, changeFrequency: "monthly" },
  { path: "/es/auditoria-finalizacion", priority: 0.7, changeFrequency: "monthly" },
  { path: "/pt/auditoria-finalizacao", priority: 0.7, changeFrequency: "monthly" },
  { path: "/dahka-one-universe", priority: 0.7, changeFrequency: "monthly" },
  { path: "/boalem-ai", priority: 0.7, changeFrequency: "monthly" },
  { path: "/dzirigpt-infinity", priority: 0.7, changeFrequency: "monthly" },
  { path: "/aura-automation-hub", priority: 0.7, changeFrequency: "monthly" },
  { path: "/dahka-fin-log", priority: 0.7, changeFrequency: "monthly" },
  { path: "/innovatepro", priority: 0.7, changeFrequency: "monthly" },
  { path: "/projectflow", priority: 0.7, changeFrequency: "monthly" },
  { path: "/dreaming", priority: 0.7, changeFrequency: "monthly" },
  { path: "/nexus-control-tower", priority: 0.7, changeFrequency: "monthly" },
  ...MARKETING_PAGES.map((page) => ({
    path: `/${page.slug}`,
    priority: 0.8,
    changeFrequency: "monthly",
  })),
  { path: "/apps", priority: 0.8, changeFrequency: "monthly" },
  ...APP_SLUGS.map((slug) => ({
    path: `/apps/${slug}`,
    priority: 0.6,
    changeFrequency: "monthly",
  })),
  {
    path: "/transparence-affiliation",
    priority: 0.5,
    changeFrequency: "monthly",
  },
]);

const LEGAL_ROUTES = Object.freeze([
  "/mentions-legales",
  "/cgv",
  "/confidentialite",
  "/contact",
]);

export default function sitemap() {
  const base = getSiteUrl();
  const lastModified = resolveSitemapLastModified();
  const routes = [...PUBLIC_ROUTES];
  if (process.env.CLIC_DINO_FEED_URL?.trim()) {
    routes.push({ path: "/produits", priority: 0.8, changeFrequency: "daily" });
  }
  if (getLegalConfig().configured) {
    for (const path of LEGAL_ROUTES) {
      routes.push({ path, priority: 0.3, changeFrequency: "yearly" });
    }
  }
  return routes.map(({ path, priority, changeFrequency, alternates }) => {
    const languages =
      hreflangLanguages(path, { siteUrl: base, absolute: true }) ||
      (alternates?.languages
        ? {
            ...alternates.languages,
            "x-default":
              alternates.languages["x-default"] || alternates.languages.fr,
          }
        : null);
    return {
      url: `${base}${path}`,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency,
      priority,
      ...(languages ? { alternates: { languages } } : {}),
    };
  });
}
