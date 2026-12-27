import NexusRepairPage, {
  generateMetadata as baseMetadata,
} from "../../nexus-repair-ai/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function NexusRepairPagePt() {
  return <NexusRepairPage forcedLocale="pt" />;
}
