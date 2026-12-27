import AiCommercePage, {
  generateMetadata as baseMetadata,
} from "../../systemes-ia-commercialisation/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function AiCommercePagePt() {
  return <AiCommercePage forcedLocale="pt" />;
}
