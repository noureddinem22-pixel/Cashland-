const IN_LANGUAGE = { fr: "fr-FR", en: "en", es: "es", pt: "pt", ar: "ar", dz: "ar-DZ" };

function absoluteUrl(path, siteUrl) {
  const base = String(siteUrl || "https://dahka-chatbot-repaired.vercel.app").replace(
    /\/+$/,
    "",
  );
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

// Generic page entity for pages that carry no more specific type. It names the
// page, its language and its place in the site; it never invents a rating, a
// review, a price or an author.
export function buildWebPageJsonLd({
  path,
  name,
  description,
  locale = "fr",
  siteUrl,
  type = "WebPage",
  breadcrumb = [],
} = {}) {
  if (!path || !name) throw new Error("buildWebPageJsonLd requires path and name");
  const url = absoluteUrl(path, siteUrl);
  const homeUrl = absoluteUrl("/", siteUrl);
  const graph = [
    {
      "@type": type,
      "@id": url,
      url,
      name,
      description: description || undefined,
      inLanguage: IN_LANGUAGE[locale] || IN_LANGUAGE.fr,
      isPartOf: { "@id": `${homeUrl}#website` },
    },
  ];
  if (breadcrumb.length > 0) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "DAHKA IA", item: homeUrl },
        ...breadcrumb.map((item, index) => ({
          "@type": "ListItem",
          position: index + 2,
          name: item.name,
          item: absoluteUrl(item.path, siteUrl),
        })),
      ],
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
