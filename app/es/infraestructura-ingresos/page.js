import InfrastructureRevenusPage, {
  generateMetadata as baseMetadata,
} from "../../infrastructure-revenus/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function InfraestructuraIngresosPageEs() {
  return <InfrastructureRevenusPage forcedLocale="es" />;
}
