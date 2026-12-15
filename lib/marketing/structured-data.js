const IN_LANGUAGE = Object.freeze({ fr: "fr-FR", en: "en" });

export function serializeJsonLd(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function absoluteUrl(path, siteUrl) {
  return new URL(path, `${siteUrl.replace(/\/+$/, "")}/`).toString();
}

export function buildHomeJsonLd({ siteUrl }) {
  const url = absoluteUrl("/", siteUrl);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        url,
        name: "DAHKA IA",
        inLanguage: ["fr-FR", "en", "ar"],
        publisher: { "@id": `${url}#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${url}#organization`,
        name: "DAHKA IA",
        url,
      },
      {
        "@type": "SoftwareApplication",
        name: "DAHKA IA",
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        url,
        inLanguage: ["fr-FR", "ar"],
      },
    ],
  };
}

export function buildMarketingJsonLd({ page, locale, siteUrl }) {
  const url = absoluteUrl(`/${page.slug}`, siteUrl);
  const inLanguage = IN_LANGUAGE[locale] || IN_LANGUAGE.fr;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: page.metaTitle,
        description: page.metaDescription,
        inLanguage,
      },
      {
        "@type": "SoftwareApplication",
        name: "DAHKA IA",
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        inLanguage: ["fr-FR", "ar"],
        description: page.metaDescription,
        featureList: page.highlights,
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: page.faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "DAHKA IA",
            item: `${siteUrl.replace(/\/+$/, "")}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: page.title,
            item: url,
          },
        ],
      },
    ],
  };
}

export function buildFaqJsonLd({ items, path, siteUrl }) {
  const url = absoluteUrl(path, siteUrl);
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
