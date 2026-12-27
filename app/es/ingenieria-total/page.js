import EngineeringPage, {
  generateMetadata as baseMetadata,
} from "../../ingenierie-totale/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function EngineeringPageEs() {
  return <EngineeringPage forcedLocale="es" />;
}
