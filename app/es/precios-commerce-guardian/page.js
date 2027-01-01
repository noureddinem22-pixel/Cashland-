import TarifsCommerceGuardianPage from "../../tarifs-commerce-guardian/page.js";

// Ruta española de precios: contenido real ES, hreflang recíproco FR/ES/PT.
export function generateMetadata() {
  return {
    title: "Precios Commerce Guardian en euros | DAHKA",
    description:
      "Diagnóstico de catálogo gratuito, piloto acompañado 149 € en pago único con presupuesto, supervisión 9/19/29 €/mes tras el piloto. Precios en euros, límites honestos, sin cobro desde esta página.",
    alternates: {
      canonical: "/es/precios-commerce-guardian",
      languages: {
        fr: "/tarifs-commerce-guardian",
        es: "/es/precios-commerce-guardian",
        pt: "/pt/precos-commerce-guardian",
        "x-default": "/tarifs-commerce-guardian",
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: "Precios Commerce Guardian en euros",
      description:
        "Gratuito, piloto 149 €, supervisión 9/19/29 €/mes tras el piloto.",
      url: "/es/precios-commerce-guardian",
      siteName: "DAHKA IA",
      locale: "es_ES",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "Precios Commerce Guardian en euros",
      description:
        "Gratuito, piloto 149 €, supervisión 9/19/29 €/mes tras el piloto.",
    },
  };
}

export default function PreciosCommerceGuardianPage() {
  return <TarifsCommerceGuardianPage forcedLocale="es" path="/es/precios-commerce-guardian" />;
}
