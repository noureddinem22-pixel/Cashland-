import AiCommercePage, {
  generateMetadata as baseMetadata,
} from "../../systemes-ia-commercialisation/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function AiCommercePageEs() {
  return <AiCommercePage forcedLocale="es" />;
}
