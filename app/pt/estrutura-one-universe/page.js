import StructurePage, {
  generateMetadata as baseMetadata,
} from "../../structure-one-universe/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function StructurePagePt() {
  return <StructurePage forcedLocale="pt" />;
}
