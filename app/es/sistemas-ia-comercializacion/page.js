import AiCommercePage, {
  generateMetadata as baseMetadata,
} from "../../systemes-ia-commercialisation/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function AiCommercePageEs() {
  return <AiCommercePage forcedLocale="es" />;
}
