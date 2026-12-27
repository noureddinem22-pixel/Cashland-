import OrganizationPage, {
  generateMetadata as baseMetadata,
} from "../../organisation-totale/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function OrganizationPagePt() {
  return <OrganizationPage forcedLocale="pt" />;
}
