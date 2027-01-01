import { listApps, getApp } from "./registry.js";
import { getAppMessages } from "./messages.js";

const IN_LANGUAGE = { fr: "fr-FR", en: "en", es: "es", pt: "pt", ar: "ar", dz: "ar-DZ" };

function absoluteUrl(path, siteUrl) {
  const base = String(siteUrl || "https://dahka-chatbot-repaired.vercel.app").replace(
    /\/+$/,
    "",
  );
  return `${base}${path}`;
}

// The apps are free, deterministic and browser-only: no rating, no review, no
// aggregateRating. The SEO audit rejects invented ones.
function appNode(app, copy, url, siteUrl, locale) {
  return {
    "@type": "SoftwareApplication",
    "@id": `${url}#software`,
    name: copy.name,
    description: copy.capability || copy.tagline,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url,
    isAccessibleForFree: true,
    inLanguage: IN_LANGUAGE[locale] || IN_LANGUAGE.fr,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    publisher: { "@id": `${absoluteUrl("/", siteUrl)}#organization` },
  };
}

export function buildAppsJsonLd({ siteUrl, locale = "fr" } = {}) {
  const t = getAppMessages(locale);
  const homeUrl = absoluteUrl("/", siteUrl);
  const url = absoluteUrl("/apps", siteUrl);
  const apps = listApps();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: t.metaTitle,
        description: t.metaDescription,
        inLanguage: IN_LANGUAGE[locale] || IN_LANGUAGE.fr,
        isPartOf: { "@id": `${homeUrl}#website` },
      },
      {
        "@type": "ItemList",
        "@id": `${url}#list`,
        numberOfItems: apps.length,
        itemListElement: apps.map((app, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: absoluteUrl(`/apps/${app.slug}`, siteUrl),
          name: t.apps[app.key].name,
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "DAHKA IA", item: homeUrl },
          { "@type": "ListItem", position: 2, name: t.title, item: url },
        ],
      },
    ],
  };
}

export function buildAppJsonLd({ slug, siteUrl, locale = "fr" } = {}) {
  const app = getApp(slug);
  if (!app) throw new Error(`unknown app: ${slug}`);
  const t = getAppMessages(locale);
  const copy = t.apps[app.key];
  const homeUrl = absoluteUrl("/", siteUrl);
  const hubUrl = absoluteUrl("/apps", siteUrl);
  const url = absoluteUrl(`/apps/${slug}`, siteUrl);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: copy.name,
        description: copy.tagline,
        inLanguage: IN_LANGUAGE[locale] || IN_LANGUAGE.fr,
        isPartOf: { "@id": `${homeUrl}#website` },
        about: { "@id": `${url}#software` },
      },
      appNode(app, copy, url, siteUrl, locale),
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "DAHKA IA", item: homeUrl },
          { "@type": "ListItem", position: 2, name: t.title, item: hubUrl },
          { "@type": "ListItem", position: 3, name: copy.name, item: url },
        ],
      },
    ],
  };
}
