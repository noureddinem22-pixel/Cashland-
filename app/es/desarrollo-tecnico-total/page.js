import DevTechPage, {
  generateMetadata as baseMetadata,
} from "../../dev-technique-total/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function DevTechPageEs() {
  return <DevTechPage forcedLocale="es" />;
}
