import RevenueEnginePage, {
  generateMetadata as baseMetadata,
} from "../../moteur-revenus-global/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function RevenueEnginePagePt() {
  return <RevenueEnginePage forcedLocale="pt" />;
}
