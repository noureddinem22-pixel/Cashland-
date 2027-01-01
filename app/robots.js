import { getSiteUrl } from "../lib/site.js";
import { TOOL_DEFINITIONS } from "../lib/tools/registry.js";
import sitemap from "./sitemap.js";

export const dynamic = "force-dynamic";

// Marketing and legal pages are listed by hand because they carry decisions
// (indexable or not, in which locale). Free tools are appended from the tools
// registry, so adding a calculator can never be forgotten here.
const STATIC_ALLOW = [
  "/", "/services", "/commerce-guardian", "/guides",
  "/en/guides", "/es/guides", "/es/commerce-guardian", "/pt/commerce-guardian",
  "/es/precios-commerce-guardian", "/pt/precos-commerce-guardian", "/tarifs-commerce-guardian", "/checklist-catalogue",
  "/partenaires", "/reviewpulse", "/outils", "/marge",
  "/tva", "/roas", "/nexus-business-ai", "/nexus-repair-ai",
  "/prix-de-vente", "/cod", "/commission-affiliation", "/es/nexus-repair-ai",
  "/pt/nexus-repair-ai", "/proofflow", "/dahka-one-universe", "/entreprises",
  "/badge-dahka-score", "/dahka-exchange", "/affiliation", "/generer-fonds",
  "/dahka-ai", "/systeme-revenus", "/es/sistema-ingresos", "/pt/sistema-receitas",
  "/trust-passport", "/es/pasaporte-confianza", "/pt/passaporte-confianca", "/flux-financier",
  "/es/flujo-financiero", "/pt/fluxo-financeiro", "/revenus-international", "/es/ingresos-internacionales",
  "/pt/receitas-internacionais", "/infrastructure-revenus", "/es/infraestructura-ingresos", "/pt/infraestrutura-receitas",
  "/global-money-making", "/es/tecnologia-global-ingresos", "/pt/tecnologia-global-receitas", "/plateforme-one-universe",
  "/es/plataforma-one-universe", "/pt/plataforma-one-universe", "/aura-capital", "/es/aura-capital",
  "/pt/aura-capital", "/moteur-revenus-global", "/es/motor-global-ingresos", "/pt/motor-global-receitas",
  "/systemes-mise-en-oeuvre", "/es/sistemas-implementacion", "/pt/sistemas-implementacao", "/ingenierie-globale",
  "/es/ingenieria-global", "/pt/engenharia-global", "/organisation-totale", "/es/organizacion-total",
  "/pt/organizacao-total", "/construire-one-universe", "/es/construir-one-universe", "/pt/construir-one-universe",
  "/centre-unifie", "/es/centro-unificado", "/pt/centro-unificado", "/finition-experte",
  "/es/acabado-experto", "/pt/acabamento-especialista", "/developpement-integral", "/es/desarrollo-integral",
  "/pt/desenvolvimento-integral", "/audit-finalisation", "/schema-architecture", "/es/esquema-arquitectura",
  "/pt/esquema-arquitetura", "/full-development", "/es/desarrollo-completo", "/pt/desenvolvimento-completo",
  "/ingenierie-totale", "/dev-technique-total", "/es/desarrollo-tecnico-total", "/pt/desenvolvimento-tecnico-total",
  "/gabarit-rapport-projet", "/systemes-ia-commercialisation", "/developpement-total-affiliation", "/finition-totale",
  "/developper-revenus", "/es/desarrollar-ingresos", "/pt/desenvolver-receitas", "/master-engineering-mission",
  "/es/mision-ingenieria-maestra", "/pt/missao-engenharia-mestre", "/prompt-maitre", "/es/prompt-maestro",
  "/pt/prompt-mestre", "/revue-experte-finale", "/es/revision-experta-final", "/pt/revisao-especialista-final",
  "/flux-one-universe", "/es/flujo-one-universe", "/pt/fluxo-one-universe", "/excellence-ingenierie",
  "/es/excelencia-ingenieria", "/pt/excelencia-engenharia", "/es/acabado-total", "/pt/acabamento-total",
  "/es/desarrollo-total-afiliacion", "/pt/desenvolvimento-total-afiliacao", "/es/sistemas-ia-comercializacion", "/pt/sistemas-ia-comercializacao",
  "/es/plantilla-informe-proyecto", "/pt/modelo-relatorio-projeto", "/es/ingenieria-total", "/pt/engenharia-total",
  "/structure-one-universe", "/es/estructura-one-universe", "/pt/estrutura-one-universe", "/es/auditoria-finalizacion",
  "/pt/auditoria-finalizacao", "/boalem-ai", "/dzirigpt-infinity", "/aura-automation-hub",
  "/dahka-fin-log", "/innovatepro", "/projectflow", "/dreaming",
  "/nexus-control-tower", "/mentions-legales", "/cgv", "/confidentialite",
  "/contact",
];

export default function robots() {
  const base = getSiteUrl();
  const allow = STATIC_ALLOW.slice();
  const add = (path) => {
    if (path && !allow.includes(path)) allow.push(path);
  };
  for (const tool of TOOL_DEFINITIONS) add(tool.path);
  // robots.txt used to be a hand-kept list that silently disagreed with the
  // sitemap (30 indexable pages, /pricing included, were missing). The sitemap is
  // now the source of truth: everything it advertises is explicitly allowed.
  try {
    for (const entry of sitemap()) add(new URL(entry.url).pathname);
  } catch {
    // A broken sitemap must not take robots.txt down with it.
  }
  return {
    rules: [{ userAgent: "*", allow, disallow: ["/api/"] }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
