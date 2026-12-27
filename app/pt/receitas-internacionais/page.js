import RevenusInternationalPage, {
  generateMetadata as baseMetadata,
} from "../../revenus-international/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function ReceitasInternacionaisPagePt() {
  return <RevenusInternationalPage forcedLocale="pt" />;
}
