import InfrastructureRevenusPage, {
  generateMetadata as baseMetadata,
} from "../../infrastructure-revenus/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function InfraestruturaReceitasPagePt() {
  return <InfrastructureRevenusPage forcedLocale="pt" />;
}
