// Pure half of app/services-localized.js: keep it JSX-free so unit tests can
// import it without a browser transform.
import { buildServicesJsonLd } from "../marketing/structured-data.js";
import { hreflangLanguages } from "../i18n/translated-routes.js";
import { getSiteUrl } from "../site.js";

export const SERVICES_PATH_BY_LOCALE = Object.freeze({
  es: "/es/servicios",
  pt: "/pt/servicos",
});

export function servicesPageMetadata({ locale, copy }) {
  const path = SERVICES_PATH_BY_LOCALE[locale] || "/services";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: {
      canonical: path,
      languages: hreflangLanguages("/services"),
    },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: path,
      type: "website",
    },
    robots: { index: true, follow: true },
  };
}

export function buildLocalizedServicesJsonLd({ locale, copy }) {
  return buildServicesJsonLd({
    siteUrl: getSiteUrl(),
    locale,
    messages: { services: copy },
    path: SERVICES_PATH_BY_LOCALE[locale] || "/services",
  });
}
