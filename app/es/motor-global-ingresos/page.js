import RevenueEnginePage, {
  generateMetadata as baseMetadata,
} from "../../moteur-revenus-global/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function RevenueEnginePageEs() {
  return <RevenueEnginePage forcedLocale="es" />;
}
