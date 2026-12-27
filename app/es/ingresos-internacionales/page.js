import RevenusInternationalPage, {
  generateMetadata as baseMetadata,
} from "../../revenus-international/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function IngresosInternacionalesPageEs() {
  return <RevenusInternationalPage forcedLocale="es" />;
}
