import EngineeringPage, {
  generateMetadata as baseMetadata,
} from "../../ingenierie-totale/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function EngineeringPagePt() {
  return <EngineeringPage forcedLocale="pt" />;
}
