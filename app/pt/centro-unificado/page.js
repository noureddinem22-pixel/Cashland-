import CentrePage, {
  generateMetadata as baseMetadata,
} from "../../centre-unifie/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function CentrePagePt() {
  return <CentrePage forcedLocale="pt" />;
}
