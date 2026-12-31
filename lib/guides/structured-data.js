const IN_LANGUAGE = Object.freeze({
  fr: "fr-FR",
  en: "en-GB",
  es: "es-ES",
});

// Field data only. `datePublished`/`dateModified` are left out on purpose: the
// articles carry no real publication date, and inventing one would be a claim
// about the content that the repository cannot support.
export function buildGuideArticleJsonLd({ article, locale = "fr", path, siteUrl }) {
  const base = String(siteUrl || "").replace(/\/+$/, "");
  const url = `${base}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.metaDescription,
    inLanguage: IN_LANGUAGE[locale] || IN_LANGUAGE.fr,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: `${base}/opengraph-image`,
    author: { "@type": "Organization", name: "DAHKA IA", url: base },
    publisher: { "@type": "Organization", name: "DAHKA IA", url: base },
  };
}
