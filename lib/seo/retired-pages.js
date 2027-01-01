// Pages retirées le 2027-01-01, en une seule table.
//
// Vingt-six pages « journal d'ingénierie » (pilotage interne, plan de rapport,
// revue de fin d'année) racontaient le même état dans trois langues : contenu
// quasi dupliqué, aucun usage client, aucune mesure. Elles redirigent en 308
// vers la seule page d'état réellement alimentée par un moteur : le flux
// financier, dans la langue du visiteur.
//
// Ajouter une page ici la retire du sitemap, de robots.txt et de l'index ;
// supprimer une entrée ne la ressuscite pas, le fichier doit revenir aussi.

export const RETIRED_PAGE_TARGETS = Object.freeze({
  fr: "/flux-financier",
  es: "/es/flujo-financiero",
  pt: "/pt/fluxo-financeiro",
});

export const RETIRED_PAGES = Object.freeze([
  {"from": "/audit-finalisation", "to": "/flux-financier", "locale": "fr", "report": "audit-finalisation"},
  {"from": "/es/auditoria-finalizacion", "to": "/es/flujo-financiero", "locale": "es", "report": "audit-finalisation"},
  {"from": "/pt/auditoria-finalizacao", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "audit-finalisation"},
  {"from": "/centre-unifie", "to": "/flux-financier", "locale": "fr", "report": "centre-unifie"},
  {"from": "/es/centro-unificado", "to": "/es/flujo-financiero", "locale": "es", "report": "centre-unifie"},
  {"from": "/pt/centro-unificado", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "centre-unifie"},
  {"from": "/construire-one-universe", "to": "/flux-financier", "locale": "fr", "report": "construire-one-universe"},
  {"from": "/es/construir-one-universe", "to": "/es/flujo-financiero", "locale": "es", "report": "construire-one-universe"},
  {"from": "/pt/construir-one-universe", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "construire-one-universe"},
  {"from": "/dev-technique-total", "to": "/flux-financier", "locale": "fr", "report": "dev-technique-total"},
  {"from": "/es/desarrollo-tecnico-total", "to": "/es/flujo-financiero", "locale": "es", "report": "dev-technique-total"},
  {"from": "/pt/desenvolvimento-tecnico-total", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "dev-technique-total"},
  {"from": "/developpement-total-affiliation", "to": "/flux-financier", "locale": "fr", "report": "dev-total-affiliation"},
  {"from": "/es/desarrollo-total-afiliacion", "to": "/es/flujo-financiero", "locale": "es", "report": "dev-total-affiliation"},
  {"from": "/pt/desenvolvimento-total-afiliacao", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "dev-total-affiliation"},
  {"from": "/developpement-integral", "to": "/flux-financier", "locale": "fr", "report": "developpement-integral"},
  {"from": "/es/desarrollo-integral", "to": "/es/flujo-financiero", "locale": "es", "report": "developpement-integral"},
  {"from": "/pt/desenvolvimento-integral", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "developpement-integral"},
  {"from": "/developper-revenus", "to": "/flux-financier", "locale": "fr", "report": "developper-revenus"},
  {"from": "/es/desarrollar-ingresos", "to": "/es/flujo-financiero", "locale": "es", "report": "developper-revenus"},
  {"from": "/pt/desenvolver-receitas", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "developper-revenus"},
  {"from": "/excellence-ingenierie", "to": "/flux-financier", "locale": "fr", "report": "excellence-ingenierie"},
  {"from": "/es/excelencia-ingenieria", "to": "/es/flujo-financiero", "locale": "es", "report": "excellence-ingenierie"},
  {"from": "/pt/excelencia-engenharia", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "excellence-ingenierie"},
  {"from": "/finition-experte", "to": "/flux-financier", "locale": "fr", "report": "finition-experte"},
  {"from": "/es/acabado-experto", "to": "/es/flujo-financiero", "locale": "es", "report": "finition-experte"},
  {"from": "/pt/acabamento-especialista", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "finition-experte"},
  {"from": "/finition-totale", "to": "/flux-financier", "locale": "fr", "report": "finition-genie"},
  {"from": "/es/acabado-total", "to": "/es/flujo-financiero", "locale": "es", "report": "finition-genie"},
  {"from": "/pt/acabamento-total", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "finition-genie"},
  {"from": "/flux-one-universe", "to": "/flux-financier", "locale": "fr", "report": "flux-one-universe"},
  {"from": "/es/flujo-one-universe", "to": "/es/flujo-financiero", "locale": "es", "report": "flux-one-universe"},
  {"from": "/pt/fluxo-one-universe", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "flux-one-universe"},
  {"from": "/full-development", "to": "/flux-financier", "locale": "fr", "report": "full-development"},
  {"from": "/es/desarrollo-completo", "to": "/es/flujo-financiero", "locale": "es", "report": "full-development"},
  {"from": "/pt/desenvolvimento-completo", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "full-development"},
  {"from": "/gabarit-rapport-projet", "to": "/flux-financier", "locale": "fr", "report": "gabarit-rapport"},
  {"from": "/es/plantilla-informe-proyecto", "to": "/es/flujo-financiero", "locale": "es", "report": "gabarit-rapport"},
  {"from": "/pt/modelo-relatorio-projeto", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "gabarit-rapport"},
  {"from": "/ingenierie-globale", "to": "/flux-financier", "locale": "fr", "report": "global-master-engineering"},
  {"from": "/es/ingenieria-global", "to": "/es/flujo-financiero", "locale": "es", "report": "global-master-engineering"},
  {"from": "/pt/engenharia-global", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "global-master-engineering"},
  {"from": "/global-money-making", "to": "/flux-financier", "locale": "fr", "report": "global-money-making"},
  {"from": "/es/tecnologia-global-ingresos", "to": "/es/flujo-financiero", "locale": "es", "report": "global-money-making"},
  {"from": "/pt/tecnologia-global-receitas", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "global-money-making"},
  {"from": "/ingenierie-totale", "to": "/flux-financier", "locale": "fr", "report": "ingenierie-totale"},
  {"from": "/es/ingenieria-total", "to": "/es/flujo-financiero", "locale": "es", "report": "ingenierie-totale"},
  {"from": "/pt/engenharia-total", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "ingenierie-totale"},
  {"from": "/master-engineering-mission", "to": "/flux-financier", "locale": "fr", "report": "master-engineering-mission"},
  {"from": "/es/mision-ingenieria-maestra", "to": "/es/flujo-financiero", "locale": "es", "report": "master-engineering-mission"},
  {"from": "/pt/missao-engenharia-mestre", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "master-engineering-mission"},
  {"from": "/organisation-totale", "to": "/flux-financier", "locale": "fr", "report": "organisation-totale"},
  {"from": "/es/organizacion-total", "to": "/es/flujo-financiero", "locale": "es", "report": "organisation-totale"},
  {"from": "/pt/organizacao-total", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "organisation-totale"},
  {"from": "/plateforme-one-universe", "to": "/flux-financier", "locale": "fr", "report": "platform-one-universe"},
  {"from": "/es/plataforma-one-universe", "to": "/es/flujo-financiero", "locale": "es", "report": "platform-one-universe"},
  {"from": "/pt/plataforma-one-universe", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "platform-one-universe"},
  {"from": "/prompt-maitre", "to": "/flux-financier", "locale": "fr", "report": "prompt-maitre"},
  {"from": "/es/prompt-maestro", "to": "/es/flujo-financiero", "locale": "es", "report": "prompt-maitre"},
  {"from": "/pt/prompt-mestre", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "prompt-maitre"},
  {"from": "/infrastructure-revenus", "to": "/flux-financier", "locale": "fr", "report": "revenue-infrastructure"},
  {"from": "/es/infraestructura-ingresos", "to": "/es/flujo-financiero", "locale": "es", "report": "revenue-infrastructure"},
  {"from": "/pt/infraestrutura-receitas", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "revenue-infrastructure"},
  {"from": "/revue-experte-finale", "to": "/flux-financier", "locale": "fr", "report": "revue-experte-finale"},
  {"from": "/es/revision-experta-final", "to": "/es/flujo-financiero", "locale": "es", "report": "revue-experte-finale"},
  {"from": "/pt/revisao-especialista-final", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "revue-experte-finale"},
  {"from": "/schema-architecture", "to": "/flux-financier", "locale": "fr", "report": "schema-architecture"},
  {"from": "/es/esquema-arquitectura", "to": "/es/flujo-financiero", "locale": "es", "report": "schema-architecture"},
  {"from": "/pt/esquema-arquitetura", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "schema-architecture"},
  {"from": "/structure-one-universe", "to": "/flux-financier", "locale": "fr", "report": "structure-one-universe"},
  {"from": "/es/estructura-one-universe", "to": "/es/flujo-financiero", "locale": "es", "report": "structure-one-universe"},
  {"from": "/pt/estrutura-one-universe", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "structure-one-universe"},
  {"from": "/systemes-ia-commercialisation", "to": "/flux-financier", "locale": "fr", "report": "systemes-ia-commercialisation"},
  {"from": "/es/sistemas-ia-comercializacion", "to": "/es/flujo-financiero", "locale": "es", "report": "systemes-ia-commercialisation"},
  {"from": "/pt/sistemas-ia-comercializacao", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "systemes-ia-commercialisation"},
  {"from": "/systemes-mise-en-oeuvre", "to": "/flux-financier", "locale": "fr", "report": "systemes-mise-en-oeuvre"},
  {"from": "/es/sistemas-implementacion", "to": "/es/flujo-financiero", "locale": "es", "report": "systemes-mise-en-oeuvre"},
  {"from": "/pt/sistemas-implementacao", "to": "/pt/fluxo-financeiro", "locale": "pt", "report": "systemes-mise-en-oeuvre"},
]);

export const RETIRED_PATHS = Object.freeze(new Set(RETIRED_PAGES.map((page) => page.from)));

export function retiredRedirects() {
  return RETIRED_PAGES.map((page) => ({
    source: page.from,
    destination: page.to,
    // permanent: Next answers 308, which crawlers treat like a 301.
    permanent: true,
  }));
}
