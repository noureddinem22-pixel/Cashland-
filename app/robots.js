import { getSiteUrl } from "../lib/site.js";

export const dynamic = "force-dynamic";

export default function robots() {
  const base = getSiteUrl();
  return {
    rules: [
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
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
