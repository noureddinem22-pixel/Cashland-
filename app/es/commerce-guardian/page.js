import CommerceGuardianPage from "../../commerce-guardian/page.js";
import { getGuardianCopy } from "../../../lib/commerce-guardian/copy.js";

// Ruta española dedicada: contenido real ES (copia, 14 reglas, insignia),
// hreflang recíproco con FR y PT. El selector global sigue FR/EN/AR/DZ.
export function generateMetadata() {
  const copy = getGuardianCopy("es");
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: {
      canonical: "/es/commerce-guardian",
      languages: {
        fr: "/commerce-guardian",
        es: "/es/commerce-guardian",
        pt: "/pt/commerce-guardian",
        "x-default": "/commerce-guardian",
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: "/es/commerce-guardian",
      siteName: "DAHKA IA",
      locale: "es_ES",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: copy.metaTitle,
      description: copy.metaDescription,
    },
  };
}

export default function CommerceGuardianPageEs() {
  return <CommerceGuardianPage forcedLocale="es" path="/es/commerce-guardian" />;
}
