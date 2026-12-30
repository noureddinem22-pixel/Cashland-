import EngineeringPage, {
  generateMetadata as baseMetadata,
} from "../../ingenierie-totale/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function EngineeringPageEs() {
  return <EngineeringPage forcedLocale="es" />;
}
