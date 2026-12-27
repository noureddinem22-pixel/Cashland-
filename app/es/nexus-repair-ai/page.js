import NexusRepairPage, {
  generateMetadata as baseMetadata,
} from "../../nexus-repair-ai/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function NexusRepairPageEs() {
  return <NexusRepairPage forcedLocale="es" />;
}
