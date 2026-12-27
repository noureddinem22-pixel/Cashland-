import EngineeringPage, {
  generateMetadata as baseMetadata,
} from "../../ingenierie-totale/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function EngineeringPagePt() {
  return <EngineeringPage forcedLocale="pt" />;
}
