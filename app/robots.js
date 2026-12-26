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
