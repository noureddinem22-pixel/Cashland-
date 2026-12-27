import PlateformeOneUniversePage, {
  generateMetadata as baseMetadata,
} from "../../plateforme-one-universe/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function PlataformaOneUniversePagePt() {
  return <PlateformeOneUniversePage forcedLocale="pt" />;
}
