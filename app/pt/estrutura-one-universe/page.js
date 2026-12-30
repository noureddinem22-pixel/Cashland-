import StructurePage, {
  generateMetadata as baseMetadata,
} from "../../structure-one-universe/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function StructurePagePt() {
  return <StructurePage forcedLocale="pt" />;
}
