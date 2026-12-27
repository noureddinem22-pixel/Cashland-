import FluxFinancierPage, {
  generateMetadata as baseMetadata,
} from "../../flux-financier/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function FlujoFinancieroPageEs() {
  return <FluxFinancierPage forcedLocale="es" />;
}
