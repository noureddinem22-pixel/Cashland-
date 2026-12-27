import StructurePage, {
  generateMetadata as baseMetadata,
} from "../../structure-one-universe/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function StructurePageEs() {
  return <StructurePage forcedLocale="es" />;
}
