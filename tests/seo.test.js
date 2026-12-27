import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";
import { APP_SLUGS } from "../lib/apps/registry.js";
import { getSiteUrl } from "../lib/site.js";

const ENV_KEYS = [
  "SITE_URL",
  "BILLING_SITE_URL",
  "LEGAL_ENTITY_NAME",
  "LEGAL_ENTITY_ADDRESS",
  "LEGAL_CONTACT_EMAIL",
  "LEGAL_PUBLICATION_DIRECTOR",
  "LEGAL_HOST_NAME",
  "LEGAL_HOST_ADDRESS",
  "CLIC_DINO_FEED_URL",
];

function reset() {
  for (const key of ENV_KEYS) delete process.env[key];
}

afterEach(reset);

test("site URL prefers SITE_URL and rejects insecure hosts", () => {
  reset();
  assert.equal(getSiteUrl({}), "https://dahka-chatbot-repaired.vercel.app");
  assert.equal(getSiteUrl({ SITE_URL: "https://dahka.test/path" }), "https://dahka.test");
  assert.equal(
    getSiteUrl({ SITE_URL: "http://dahka.test" }),
    "https://dahka-chatbot-repaired.vercel.app",
  );
  assert.equal(
    getSiteUrl({ SITE_URL: "http://localhost:3000" }),
    "http://localhost:3000",
  );
});

test("robots allows public pages and blocks API routes", () => {
  process.env.SITE_URL = "https://dahka.test";
  const value = robots();
  assert.deepEqual(value.rules, [
    {
      userAgent: "*",
      allow: [
        "/",
        "/services",
        "/commerce-guardian",
        "/guides",
        "/en/guides",
        "/es/guides",
        "/es/commerce-guardian",
        "/pt/commerce-guardian",
        "/es/precios-commerce-guardian",
        "/pt/precos-commerce-guardian",
        "/tarifs-commerce-guardian",
        "/checklist-catalogue",
        "/partenaires",
        "/reviewpulse",
        "/outils",
        "/marge",
        "/tva",
        "/roas",
        "/nexus-business-ai",
        "/nexus-repair-ai",
        "/es/nexus-repair-ai",
        "/pt/nexus-repair-ai",
        "/proofflow",
        "/dahka-one-universe",
        "/entreprises",
        "/badge-dahka-score",
        "/dahka-exchange",
        "/affiliation",
        "/generer-fonds",
        "/dahka-ai",
        "/systeme-revenus",
        "/es/sistema-ingresos",
        "/pt/sistema-receitas",
        "/trust-passport",
        "/es/pasaporte-confianza",
        "/pt/passaporte-confianca",
        "/flux-financier",
        "/es/flujo-financiero",
        "/pt/fluxo-financeiro",
        "/revenus-international",
        "/es/ingresos-internacionales",
        "/pt/receitas-internacionais",
        "/infrastructure-revenus",
        "/es/infraestructura-ingresos",
        "/pt/infraestrutura-receitas",
        "/global-money-making",
        "/es/tecnologia-global-ingresos",
        "/pt/tecnologia-global-receitas",
        "/plateforme-one-universe",
        "/es/plataforma-one-universe",
        "/pt/plataforma-one-universe",
        "/aura-capital",
        "/es/aura-capital",
        "/pt/aura-capital",
        "/moteur-revenus-global",
        "/es/motor-global-ingresos",
        "/pt/motor-global-receitas",
        "/systemes-mise-en-oeuvre",
        "/es/sistemas-implementacion",
        "/pt/sistemas-implementacao",
        "/ingenierie-globale",
        "/es/ingenieria-global",
        "/pt/engenharia-global",
        "/organisation-totale",
        "/es/organizacion-total",
        "/pt/organizacao-total",
        "/construire-one-universe",
        "/es/construir-one-universe",
        "/pt/construir-one-universe",
        "/centre-unifie",
        "/es/centro-unificado",
        "/pt/centro-unificado",
        "/finition-experte",
        "/es/acabado-experto",
        "/pt/acabamento-especialista",
        "/developpement-integral",
        "/es/desarrollo-integral",
        "/pt/desenvolvimento-integral",
        "/audit-finalisation",
        "/schema-architecture",
        "/es/esquema-arquitectura",
        "/pt/esquema-arquitetura",
        "/full-development",
        "/es/desarrollo-completo",
        "/pt/desenvolvimento-completo",
        "/ingenierie-totale",
        "/dev-technique-total",
        "/es/desarrollo-tecnico-total",
        "/pt/desenvolvimento-tecnico-total",
        "/gabarit-rapport-projet",
        "/systemes-ia-commercialisation",
        "/developpement-total-affiliation",
        "/finition-totale",
        "/developper-revenus",
        "/es/desarrollar-ingresos",
        "/pt/desenvolver-receitas",
        "/master-engineering-mission",
        "/es/mision-ingenieria-maestra",
        "/pt/missao-engenharia-mestre",
        "/prompt-maitre",
        "/es/prompt-maestro",
        "/pt/prompt-mestre",
        "/revue-experte-finale",
        "/es/revision-experta-final",
        "/pt/revisao-especialista-final",
        "/es/acabado-total",
        "/pt/acabamento-total",
        "/es/desarrollo-total-afiliacion",
        "/pt/desenvolvimento-total-afiliacao",
        "/es/sistemas-ia-comercializacion",
        "/pt/sistemas-ia-comercializacao",
        "/es/plantilla-informe-proyecto",
        "/pt/modelo-relatorio-projeto",
        "/es/ingenieria-total",
        "/pt/engenharia-total",
        "/structure-one-universe",
        "/es/estructura-one-universe",
        "/pt/estrutura-one-universe",
        "/es/auditoria-finalizacion",
        "/pt/auditoria-finalizacao",
        "/boalem-ai",
        "/dzirigpt-infinity",
        "/aura-automation-hub",
        "/dahka-fin-log",
        "/innovatepro",
        "/projectflow",
        "/dreaming",
        "/nexus-control-tower",
        "/mentions-legales",
        "/cgv",
        "/confidentialite",
        "/contact",
      ],
      disallow: ["/api/"],
    },
  ]);
  assert.equal(value.sitemap, "https://dahka.test/sitemap.xml");
  assert.equal(value.host, "https://dahka.test");
});

test("sitemap lists the revenue pages and skips legal pages until configured", () => {
  process.env.SITE_URL = "https://dahka.test";
  const urls = sitemap().map((entry) => entry.url);
  assert.deepEqual(urls, [
    "https://dahka.test/",
    "https://dahka.test/pricing",
    "https://dahka.test/services",
    "https://dahka.test/commerce-guardian",
    "https://dahka.test/guides",
    "https://dahka.test/checklist-catalogue",
    "https://dahka.test/partenaires",
    "https://dahka.test/guides/erreurs-catalogue-e-commerce",
    "https://dahka.test/guides/sku-manquant-ou-en-double-shopify",
    "https://dahka.test/guides/fiches-produits-incompletes",
    "https://dahka.test/en/guides",
    "https://dahka.test/en/guides/ecommerce-catalogue-errors",
    "https://dahka.test/en/guides/missing-or-duplicate-sku-shopify",
    "https://dahka.test/en/guides/incomplete-product-listings",
    "https://dahka.test/es/guides",
    "https://dahka.test/es/guides/errores-catalogo-ecommerce",
    "https://dahka.test/es/guides/sku-ausente-o-duplicado-shopify",
    "https://dahka.test/es/guides/fichas-producto-incompletas",
    "https://dahka.test/es/commerce-guardian",
    "https://dahka.test/pt/commerce-guardian",
    "https://dahka.test/es/precios-commerce-guardian",
    "https://dahka.test/pt/precos-commerce-guardian",
    "https://dahka.test/tarifs-commerce-guardian",
    "https://dahka.test/reviewpulse",
    "https://dahka.test/outils",
    "https://dahka.test/marge",
    "https://dahka.test/tva",
    "https://dahka.test/roas",
    "https://dahka.test/nexus-business-ai",
    "https://dahka.test/nexus-repair-ai",
    "https://dahka.test/es/nexus-repair-ai",
    "https://dahka.test/pt/nexus-repair-ai",
    "https://dahka.test/proofflow",
    "https://dahka.test/entreprises",
    "https://dahka.test/badge-dahka-score",
    "https://dahka.test/dahka-exchange",
    "https://dahka.test/affiliation",
    "https://dahka.test/generer-fonds",
    "https://dahka.test/dahka-ai",
    "https://dahka.test/systeme-revenus",
    "https://dahka.test/es/sistema-ingresos",
    "https://dahka.test/pt/sistema-receitas",
    "https://dahka.test/trust-passport",
    "https://dahka.test/es/pasaporte-confianza",
    "https://dahka.test/pt/passaporte-confianca",
    "https://dahka.test/flux-financier",
    "https://dahka.test/es/flujo-financiero",
    "https://dahka.test/pt/fluxo-financeiro",
    "https://dahka.test/revenus-international",
    "https://dahka.test/es/ingresos-internacionales",
    "https://dahka.test/pt/receitas-internacionais",
    "https://dahka.test/infrastructure-revenus",
    "https://dahka.test/es/infraestructura-ingresos",
    "https://dahka.test/pt/infraestrutura-receitas",
    "https://dahka.test/global-money-making",
    "https://dahka.test/es/tecnologia-global-ingresos",
    "https://dahka.test/pt/tecnologia-global-receitas",
    "https://dahka.test/plateforme-one-universe",
    "https://dahka.test/es/plataforma-one-universe",
    "https://dahka.test/pt/plataforma-one-universe",
    "https://dahka.test/aura-capital",
    "https://dahka.test/es/aura-capital",
    "https://dahka.test/pt/aura-capital",
    "https://dahka.test/moteur-revenus-global",
    "https://dahka.test/es/motor-global-ingresos",
    "https://dahka.test/pt/motor-global-receitas",
    "https://dahka.test/systemes-mise-en-oeuvre",
    "https://dahka.test/es/sistemas-implementacion",
    "https://dahka.test/pt/sistemas-implementacao",
    "https://dahka.test/ingenierie-globale",
    "https://dahka.test/es/ingenieria-global",
    "https://dahka.test/pt/engenharia-global",
    "https://dahka.test/organisation-totale",
    "https://dahka.test/es/organizacion-total",
    "https://dahka.test/pt/organizacao-total",
    "https://dahka.test/construire-one-universe",
    "https://dahka.test/es/construir-one-universe",
    "https://dahka.test/pt/construir-one-universe",
    "https://dahka.test/centre-unifie",
    "https://dahka.test/es/centro-unificado",
    "https://dahka.test/pt/centro-unificado",
    "https://dahka.test/finition-experte",
    "https://dahka.test/es/acabado-experto",
    "https://dahka.test/pt/acabamento-especialista",
    "https://dahka.test/developpement-integral",
    "https://dahka.test/es/desarrollo-integral",
    "https://dahka.test/pt/desenvolvimento-integral",
    "https://dahka.test/audit-finalisation",
    "https://dahka.test/schema-architecture",
    "https://dahka.test/es/esquema-arquitectura",
    "https://dahka.test/pt/esquema-arquitetura",
    "https://dahka.test/full-development",
    "https://dahka.test/es/desarrollo-completo",
    "https://dahka.test/pt/desenvolvimento-completo",
    "https://dahka.test/ingenierie-totale",
    "https://dahka.test/dev-technique-total",
    "https://dahka.test/es/desarrollo-tecnico-total",
    "https://dahka.test/pt/desenvolvimento-tecnico-total",
    "https://dahka.test/gabarit-rapport-projet",
    "https://dahka.test/systemes-ia-commercialisation",
    "https://dahka.test/developpement-total-affiliation",
    "https://dahka.test/finition-totale",
    "https://dahka.test/developper-revenus",
    "https://dahka.test/es/desarrollar-ingresos",
    "https://dahka.test/pt/desenvolver-receitas",
    "https://dahka.test/master-engineering-mission",
    "https://dahka.test/es/mision-ingenieria-maestra",
    "https://dahka.test/pt/missao-engenharia-mestre",
    "https://dahka.test/prompt-maitre",
    "https://dahka.test/es/prompt-maestro",
    "https://dahka.test/pt/prompt-mestre",
    "https://dahka.test/revue-experte-finale",
    "https://dahka.test/es/revision-experta-final",
    "https://dahka.test/pt/revisao-especialista-final",
    "https://dahka.test/es/acabado-total",
    "https://dahka.test/pt/acabamento-total",
    "https://dahka.test/es/desarrollo-total-afiliacion",
    "https://dahka.test/pt/desenvolvimento-total-afiliacao",
    "https://dahka.test/es/sistemas-ia-comercializacion",
    "https://dahka.test/pt/sistemas-ia-comercializacao",
    "https://dahka.test/es/plantilla-informe-proyecto",
    "https://dahka.test/pt/modelo-relatorio-projeto",
    "https://dahka.test/es/ingenieria-total",
    "https://dahka.test/pt/engenharia-total",
    "https://dahka.test/structure-one-universe",
    "https://dahka.test/es/estructura-one-universe",
    "https://dahka.test/pt/estrutura-one-universe",
    "https://dahka.test/es/auditoria-finalizacion",
    "https://dahka.test/pt/auditoria-finalizacao",
    "https://dahka.test/dahka-one-universe",
    "https://dahka.test/boalem-ai",
    "https://dahka.test/dzirigpt-infinity",
    "https://dahka.test/aura-automation-hub",
    "https://dahka.test/dahka-fin-log",
    "https://dahka.test/innovatepro",
    "https://dahka.test/projectflow",
    "https://dahka.test/dreaming",
    "https://dahka.test/nexus-control-tower",
    "https://dahka.test/assistant-darija",
    "https://dahka.test/chatbot-francais",
    "https://dahka.test/chatbot-entreprise",
    "https://dahka.test/alternative-chatgpt",
    "https://dahka.test/apps",
    ...APP_SLUGS.map((slug) => `https://dahka.test/apps/${slug}`),
    "https://dahka.test/transparence-affiliation",
  ]);
});

function hasExactUrl(urls, expected) {
  return urls.some((url) => url === expected);
}

test("sitemap adds the product catalog only when the feed is configured", () => {
  reset();
  process.env.SITE_URL = "https://dahka.test";
  assert.equal(
    sitemap().some((entry) => entry.url.endsWith("/produits")),
    false,
  );

  process.env.CLIC_DINO_FEED_URL = "https://feed.test/products.json";
  const urls = sitemap().map((entry) => entry.url);
  assert.equal(hasExactUrl(urls, "https://dahka.test/produits"), true);
});

test("sitemap adds legal pages only when the legal identity is complete", () => {
  process.env.SITE_URL = "https://dahka.test";
  process.env.LEGAL_ENTITY_NAME = "DAHKA";
  process.env.LEGAL_ENTITY_ADDRESS = "1 rue Test, Paris";
  process.env.LEGAL_CONTACT_EMAIL = "contact@dahka.test";
  process.env.LEGAL_PUBLICATION_DIRECTOR = "Amina Test";
  process.env.LEGAL_HOST_NAME = "Vercel";
  process.env.LEGAL_HOST_ADDRESS = "1 place Test, Paris";

  const urls = sitemap().map((entry) => entry.url);
  assert.equal(hasExactUrl(urls, "https://dahka.test/cgv"), true);
  assert.equal(hasExactUrl(urls, "https://dahka.test/confidentialite"), true);
  assert.equal(hasExactUrl(urls, "https://dahka.test/mentions-legales"), true);
  assert.equal(hasExactUrl(urls, "https://dahka.test/contact"), true);
});
