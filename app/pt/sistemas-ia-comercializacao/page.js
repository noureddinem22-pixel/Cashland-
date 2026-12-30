import AiCommercePage, {
  generateMetadata as baseMetadata,
} from "../../systemes-ia-commercialisation/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function AiCommercePagePt() {
  return <AiCommercePage forcedLocale="pt" />;
}
