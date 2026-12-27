import CentrePage, {
  generateMetadata as baseMetadata,
} from "../../centre-unifie/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function CentrePageEs() {
  return <CentrePage forcedLocale="es" />;
}
