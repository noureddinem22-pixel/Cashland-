import { getCalcCopy, getCalcName } from "./copy.js";

const IN_LANGUAGE = {
  fr: "fr-FR",
  en: "en",
  ar: "ar",
  dz: "ar-DZ",
};

function absoluteUrl(path, siteUrl) {
  const base = String(siteUrl || "https://dahka-chatbot-repaired.vercel.app").replace(
    /\/+$/,
    "",
  );
  return `${base}${path}`;
}

// WebPage + free SoftwareApplication + FAQPage + BreadcrumbList. No ratings, no
// reviews, no invented aggregate: the SEO audit rejects those.
export function buildCalcJsonLd({ toolId, path, name, siteUrl, locale = "fr" }) {
  const copy = getCalcCopy(toolId, locale);
  if (!copy) throw new Error(`unknown calculator: ${toolId}`);
  const homeUrl = absoluteUrl("/", siteUrl);
  const url = absoluteUrl(path, siteUrl);
  const productName = name || getCalcName(toolId);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: copy.metaTitle,
        description: copy.metaDescription,
        inLanguage: IN_LANGUAGE[locale] || IN_LANGUAGE.fr,
        isPartOf: { "@id": `${homeUrl}#website` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#software`,
        name: productName,
        alternateName: copy.title,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: copy.eyebrow,
        operatingSystem: "Web",
        isAccessibleForFree: true,
        url,
        description: copy.metaDescription,
        inLanguage: ["fr-FR", "en", "ar", "ar-DZ"],
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        publisher: { "@id": `${homeUrl}#organization` },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: copy.faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "DAHKA IA", item: homeUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "Outils",
            item: absoluteUrl("/outils", siteUrl),
          },
          { "@type": "ListItem", position: 3, name: productName, item: url },
        ],
      },
    ],
  };
}
