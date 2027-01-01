import { currencyDecimals, currencyDivisor } from "../billing/format.js";
import { getMessages } from "../i18n/messages.js";
import { getMarginCopy } from "../margin/copy.js";
import { getVatCopy } from "../vat/copy.js";
import { getToolsCopy } from "../tools/copy.js";
import { getRoasCopy } from "../roas/copy.js";
import { getNexusCopy } from "../nexus/copy.js";
import { getRepairCopy } from "../repair/copy.js";
import { listTools } from "../tools/registry.js";
import { getReviewPulseCopy } from "../reviewpulse/engine.js";
import { SERVICE_OFFERS } from "../services/offers.js";
import { buildOrganizationNode } from "../seo/organization.js";

const IN_LANGUAGE = Object.freeze({
  fr: "fr-FR",
  en: "en",
  ar: "ar",
  dz: "ar-DZ",
  es: "es",
  pt: "pt",
});
const SERVICE_CURRENCIES = Object.freeze(["EUR", "USD", "DZD"]);

export function serializeJsonLd(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function absoluteUrl(path, siteUrl) {
  return new URL(path, `${siteUrl.replace(/\/+$/, "")}/`).toString();
}

export function buildHomeJsonLd({ siteUrl, contactEmail, sameAs, legal } = {}) {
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
      buildOrganizationNode({ siteUrl, contactEmail, sameAs, legal }),
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#boalem-ai`,
        name: "BOALEM AI",
        alternateName: "DAHKA IA",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url,
        description:
          "Assistant IA conversationnel multilingue (français, anglais, arabe RTL et darija algérienne) avec modes métier E-commerce, Devis B2B et Support Client.",
        inLanguage: ["fr-FR", "en", "ar", "ar-DZ", "es", "pt"],
        publisher: { "@id": `${url}#organization` },
      },
    ],
  };
}

export function buildServicesJsonLd({
  siteUrl,
  locale = "fr",
  messages,
  offers = SERVICE_OFFERS,
  path = "/services",
}) {
  const homeUrl = absoluteUrl("/", siteUrl);
  const url = absoluteUrl(path, siteUrl);
  const copy = messages?.services || getMessages(locale).services;
  const inLanguage = IN_LANGUAGE[locale] || IN_LANGUAGE.fr;

  const itemListElement = offers.map((offer) => {
    const offerCopy = copy.offers?.[offer.id] || {};
    const priceSpecification = SERVICE_CURRENCIES.filter(
      (code) =>
        Number.isInteger(offer.referencePrices?.[code]) &&
        offer.referencePrices[code] > 0,
    ).map((code) => {
      const minor = offer.referencePrices[code];
      const value = (minor / currencyDivisor(code)).toFixed(currencyDecimals(code));
      const spec = {
        "@type": "UnitPriceSpecification",
        price: value,
        priceCurrency: code,
      };
      if (offer.cadence === "monthly") {
        spec.billingDuration = "P1M";
        spec.unitCode = "MON";
      }
      return spec;
    });

    return {
      "@type": "Offer",
      url: `${url}?offer=${offer.id}#devis`,
      itemOffered: {
        "@type": "Service",
        name: offerCopy.name || offer.id,
        description: offerCopy.detail || "",
      },
      priceSpecification,
    };
  });

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: copy.metaTitle,
        description: copy.metaDescription,
        inLanguage,
        isPartOf: { "@id": `${homeUrl}#website` },
      },
      {
        "@type": "ProfessionalService",
        "@id": `${url}#professional-service`,
        name: "DAHKA IA — Services & Audit IA",
        url,
        description: copy.metaDescription,
        provider: { "@id": `${homeUrl}#organization` },
        areaServed: ["FR", "EU", "DZ", "US"],
        availableLanguage: [...new Set(["fr-FR", "en", "ar", "ar-DZ", inLanguage])],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          "@id": `${url}#offer-catalog`,
          name: copy.title,
          itemListElement,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "DAHKA IA",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: copy.title,
            item: url,
          },
        ],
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

export function buildPricingJsonLd({
  siteUrl,
  path = "/pricing",
  locale = "fr",
  messages,
  planName = "DAHKA Pro",
  monthly = {},
  yearly = {},
}) {
  const homeUrl = absoluteUrl("/", siteUrl);
  const url = absoluteUrl(path, siteUrl);
  const inLanguage = IN_LANGUAGE[locale] || IN_LANGUAGE.fr;
  const copy = messages || {};
  const pageTitle = copy.pageTitle || planName;
  const pageDescription = copy.subtitle || "";
  const productUrl = `${url}#pro`;

  const toOffer = (view, billingDuration) => {
    const amount = Number(view?.amount);
    const currency = String(view?.chargeCurrency || "").toUpperCase();
    if (!Number.isFinite(amount) || amount <= 0 || !currency) return null;
    const price = (amount / currencyDivisor(currency)).toFixed(
      currencyDecimals(currency),
    );
    return {
      "@type": "Offer",
      price,
      priceCurrency: currency,
      availability: "https://schema.org/InStock",
      url: productUrl,
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price,
        priceCurrency: currency,
        billingDuration,
      },
    };
  };

  const offers = [
    toOffer(monthly, "P1M"),
    toOffer(yearly, "P1Y"),
  ].filter(Boolean);

  const graph = [
    {
      "@type": "WebPage",
      "@id": url,
      url,
      name: pageTitle,
      description: pageDescription,
      inLanguage,
      isPartOf: { "@id": `${homeUrl}#website` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "DAHKA IA", item: homeUrl },
        { "@type": "ListItem", position: 2, name: pageTitle, item: url },
      ],
    },
  ];

  if (offers.length > 0) {
    graph.push({
      "@type": "Product",
      "@id": productUrl,
      name: planName,
      description: pageDescription,
      url: productUrl,
      brand: { "@id": `${homeUrl}#organization` },
      offers,
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

export function buildReviewPulseJsonLd({ siteUrl, locale = "fr" }) {
  const homeUrl = absoluteUrl("/", siteUrl);
  const servicesUrl = absoluteUrl("/services", siteUrl);
  const url = absoluteUrl("/reviewpulse", siteUrl);
  const copy = getReviewPulseCopy(locale);
  const inLanguage = IN_LANGUAGE[locale] || IN_LANGUAGE.fr;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: copy.metaTitle,
        description: copy.metaDescription,
        inLanguage,
        isPartOf: { "@id": `${homeUrl}#website` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#software`,
        name: "ReviewPulse",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        isAccessibleForFree: true,
        url,
        description: copy.metaDescription,
        inLanguage: ["fr-FR", "en", "ar", "ar-DZ", "es", "pt"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "EUR",
        },
        publisher: { "@id": `${homeUrl}#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "DAHKA IA",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Services",
            item: servicesUrl,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "ReviewPulse",
            item: url,
          },
        ],
      },
    ],
  };
}

export function buildMarginJsonLd({ siteUrl, locale = "fr" }) {
  const homeUrl = absoluteUrl("/", siteUrl);
  const appsUrl = absoluteUrl("/apps", siteUrl);
  const url = absoluteUrl("/marge", siteUrl);
  const copy = getMarginCopy(locale);
  const inLanguage = IN_LANGUAGE[locale] || IN_LANGUAGE.fr;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: copy.metaTitle,
        description: copy.metaDescription,
        inLanguage,
        isPartOf: { "@id": `${homeUrl}#website` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#software`,
        name: "Marge Nette",
        alternateName: copy.title,
        applicationCategory: "FinanceApplication",
        applicationSubCategory: "Profit margin calculator",
        operatingSystem: "Web",
        isAccessibleForFree: true,
        url,
        description: copy.metaDescription,
        inLanguage: ["fr-FR", "en", "ar", "ar-DZ", "es", "pt"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "EUR",
        },
        publisher: { "@id": `${homeUrl}#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "DAHKA IA",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Applications",
            item: appsUrl,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "Marge Nette",
            item: url,
          },
        ],
      },
    ],
  };
}

export function buildVatJsonLd({ siteUrl, locale = "fr" }) {
  const homeUrl = absoluteUrl("/", siteUrl);
  const url = absoluteUrl("/tva", siteUrl);
  const copy = getVatCopy(locale);
  const inLanguage = IN_LANGUAGE[locale] || IN_LANGUAGE.fr;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: copy.metaTitle,
        description: copy.metaDescription,
        inLanguage,
        isPartOf: { "@id": `${homeUrl}#website` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#software`,
        name: "TVA CLAIRE",
        alternateName: copy.title,
        applicationCategory: "FinanceApplication",
        applicationSubCategory: "VAT calculator",
        operatingSystem: "Web",
        isAccessibleForFree: true,
        url,
        description: copy.metaDescription,
        inLanguage: ["fr-FR", "en", "ar", "ar-DZ", "es", "pt"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "EUR",
        },
        publisher: { "@id": `${homeUrl}#organization` },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: copy.faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "DAHKA IA",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Applications",
            item: absoluteUrl("/apps", siteUrl),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "TVA CLAIRE",
            item: url,
          },
        ],
      },
    ],
  };
}

export function buildToolsJsonLd({ siteUrl, locale = "fr" }) {
  const homeUrl = absoluteUrl("/", siteUrl);
  const url = absoluteUrl("/outils", siteUrl);
  const copy = getToolsCopy(locale);
  const tools = listTools(locale);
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
        "@type": "ItemList",
        "@id": `${url}#tools`,
        name: copy.title,
        numberOfItems: tools.length,
        itemListElement: tools.map((tool, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: tool.name,
          url: absoluteUrl(tool.path, siteUrl),
          item: {
            "@type": "SoftwareApplication",
            name: tool.name,
            url: absoluteUrl(tool.path, siteUrl),
            applicationCategory: "BusinessApplication",
            isAccessibleForFree: true,
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "EUR",
            },
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "DAHKA IA",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: copy.title,
            item: url,
          },
        ],
      },
    ],
  };
}

export function buildRoasJsonLd({ siteUrl, locale = "fr" }) {
  const homeUrl = absoluteUrl("/", siteUrl);
  const url = absoluteUrl("/roas", siteUrl);
  const copy = getRoasCopy(locale);
  const inLanguage = IN_LANGUAGE[locale] || IN_LANGUAGE.fr;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: copy.metaTitle,
        description: copy.metaDescription,
        inLanguage,
        isPartOf: { "@id": `${homeUrl}#website` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#software`,
        name: "ROAS CLAIRE",
        alternateName: copy.title,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "Advertising ROI calculator",
        operatingSystem: "Web",
        isAccessibleForFree: true,
        url,
        description: copy.metaDescription,
        inLanguage: ["fr-FR", "en", "ar", "ar-DZ", "es", "pt"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "EUR",
        },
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
          {
            "@type": "ListItem",
            position: 1,
            name: "DAHKA IA",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Outils gratuits",
            item: absoluteUrl("/outils", siteUrl),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "ROAS CLAIRE",
            item: url,
          },
        ],
      },
    ],
  };
}

export function buildNexusJsonLd({ siteUrl, locale = "fr" }) {
  const homeUrl = absoluteUrl("/", siteUrl);
  const url = absoluteUrl("/nexus-business-ai", siteUrl);
  const copy = getNexusCopy(locale);
  const inLanguage = IN_LANGUAGE[locale] || IN_LANGUAGE.fr;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: copy.metaTitle,
        description: copy.metaDescription,
        inLanguage,
        isPartOf: { "@id": `${homeUrl}#website` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#software`,
        name: "NEXUS BUSINESS AI",
        alternateName: copy.title,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "Lead qualification scoring",
        operatingSystem: "Web",
        isAccessibleForFree: true,
        url,
        description: copy.metaDescription,
        inLanguage: ["fr-FR", "en", "ar", "ar-DZ", "es", "pt"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "EUR",
        },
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
          {
            "@type": "ListItem",
            position: 1,
            name: "DAHKA IA",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Outils gratuits",
            item: absoluteUrl("/outils", siteUrl),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "NEXUS BUSINESS AI",
            item: url,
          },
        ],
      },
    ],
  };
}

export function buildRepairJsonLd({ siteUrl, locale = "fr" }) {
  const homeUrl = absoluteUrl("/", siteUrl);
  const path =
    locale === "es"
      ? "/es/nexus-repair-ai"
      : locale === "pt"
        ? "/pt/nexus-repair-ai"
        : "/nexus-repair-ai";
  const url = absoluteUrl(path, siteUrl);
  const copy = getRepairCopy(locale);
  const inLanguage = IN_LANGUAGE[locale] || IN_LANGUAGE.fr;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: copy.metaTitle,
        description: copy.metaDescription,
        inLanguage,
        isPartOf: { "@id": `${homeUrl}#website` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#software`,
        name: "NEXUS REPAIR AI",
        alternateName: copy.title,
        applicationCategory: "UtilitiesApplication",
        applicationSubCategory: "Device fault triage",
        operatingSystem: "Web",
        isAccessibleForFree: true,
        url,
        description: copy.metaDescription,
        inLanguage: ["fr-FR", "en", "ar", "ar-DZ", "es", "pt"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "EUR",
        },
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
          {
            "@type": "ListItem",
            position: 1,
            name: "DAHKA IA",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Outils gratuits",
            item: absoluteUrl("/outils", siteUrl),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "NEXUS REPAIR AI",
            item: url,
          },
        ],
      },
    ],
  };
}
