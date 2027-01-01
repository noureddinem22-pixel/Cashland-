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
  "/pt/receitas-internacionais", 
  
  "/aura-capital", "/es/aura-capital",
  "/pt/aura-capital", "/moteur-revenus-global", "/es/motor-global-ingresos", "/pt/motor-global-receitas",
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  "/boalem-ai", "/dzirigpt-infinity", "/aura-automation-hub",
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
