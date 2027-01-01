import CommerceGuardianPage from "../../commerce-guardian/page.js";
import { getGuardianCopy } from "../../../lib/commerce-guardian/copy.js";

// Rota portuguesa dedicada: conteúdo real PT (cópia, 14 regras, selo),
// hreflang recíproco com FR e ES. O seletor global continua FR/EN/AR/DZ.
export function generateMetadata() {
  const copy = getGuardianCopy("pt");
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: {
      canonical: "/pt/commerce-guardian",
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
      url: "/pt/commerce-guardian",
      siteName: "DAHKA IA",
      locale: "pt_PT",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: copy.metaTitle,
      description: copy.metaDescription,
    },
  };
}

export default function CommerceGuardianPagePt() {
  return <CommerceGuardianPage forcedLocale="pt" path="/pt/commerce-guardian" />;
}
