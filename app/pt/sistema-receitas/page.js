import SystemeRevenusPage, {
  generateMetadata as baseMetadata,
} from "../../systeme-revenus/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function SistemaReceitasPagePt() {
  return <SystemeRevenusPage forcedLocale="pt" />;
}
