import PlateformeOneUniversePage, {
  generateMetadata as baseMetadata,
} from "../../plateforme-one-universe/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function PlataformaOneUniversePageEs() {
  return <PlateformeOneUniversePage forcedLocale="es" />;
}
