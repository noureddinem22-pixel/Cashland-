import TarifsCommerceGuardianPage from "../../tarifs-commerce-guardian/page.js";

// Rota portuguesa de preços: conteúdo real PT, hreflang recíproco FR/ES/PT.
export function generateMetadata() {
  return {
    title: "Preços Commerce Guardian em euros | DAHKA",
    description:
      "Diagnóstico de catálogo gratuito, piloto acompanhado 149 € em pagamento único com orçamento, supervisão 9/19/29 €/mês após o piloto. Preços em euros, limites honestos, sem cobrança a partir desta página.",
    alternates: {
      canonical: "/pt/precos-commerce-guardian",
      languages: {
        fr: "/tarifs-commerce-guardian",
        es: "/es/precios-commerce-guardian",
        pt: "/pt/precos-commerce-guardian",
        "x-default": "/tarifs-commerce-guardian",
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: "Preços Commerce Guardian em euros",
      description:
        "Gratuito, piloto 149 €, supervisão 9/19/29 €/mês após o piloto.",
      url: "/pt/precos-commerce-guardian",
      siteName: "DAHKA IA",
      locale: "pt_PT",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "Preços Commerce Guardian em euros",
      description:
        "Gratuito, piloto 149 €, supervisão 9/19/29 €/mês após o piloto.",
    },
  };
}

export default function PrecosCommerceGuardianPage() {
  return <TarifsCommerceGuardianPage forcedLocale="pt" path="/pt/precos-commerce-guardian" />;
}
