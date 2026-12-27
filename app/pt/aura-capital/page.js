import AuraCapitalPage, {
  generateMetadata as baseMetadata,
} from "../../aura-capital/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function AuraCapitalPagePt() {
  return <AuraCapitalPage forcedLocale="pt" />;
}
