import SystemeRevenusPage, {
  generateMetadata as baseMetadata,
} from "../../systeme-revenus/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function SistemaIngresosPageEs() {
  return <SystemeRevenusPage forcedLocale="es" />;
}
