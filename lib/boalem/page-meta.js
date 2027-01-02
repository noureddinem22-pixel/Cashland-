// Métadonnées et données structurées de /boalem, hors du composant serveur pour
// être testables sans CSS ni JSX.

import { BRAND, MODES, PROVERBS } from "./content.js";

export const BOALEM_TITLE = "بوعلام · BOALEM — مساعد الدارجة الجزائرية | DAHKA";
export const BOALEM_DESCRIPTION =
  "بوعلام مساعد بالدارجة الجزائرية: دردشة، أمثال، رسائل، تحضير مقابلة، وميزانية بالدينار. Réponses en darija algérienne, arabe ou français, avec sources vérifiables.";

export function boalemMetadata() {
  return {
    title: BOALEM_TITLE,
    description: BOALEM_DESCRIPTION,
    alternates: { canonical: BRAND.path },
    robots: { index: true, follow: true },
    openGraph: {
      title: BOALEM_TITLE,
      description: BOALEM_DESCRIPTION,
      url: BRAND.path,
      siteName: "DAHKA IA",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: BOALEM_TITLE,
      description: BOALEM_DESCRIPTION,
    },
  };
}

export function boalemJsonLd(siteUrl) {
  const site = String(siteUrl || "").replace(/\/+$/, "");
  const url = `${site}${BRAND.path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: `${BRAND.name} · ${BRAND.nameAr}`,
        url,
        description: BOALEM_DESCRIPTION,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        inLanguage: ["ar-DZ", "fr"],
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "DZD" },
        featureList: MODES.map((mode) => `${mode.ar} · ${mode.fr}`),
        about: PROVERBS.map((proverb) => proverb.text),
        publisher: { "@type": "Organization", name: "DAHKA IA", url: site },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "DAHKA", item: `${site}/` },
          { "@type": "ListItem", position: 2, name: BRAND.nameAr, item: url },
        ],
      },
    ],
  };
}
