import ExcellencePage, {
  generateMetadata as baseMetadata,
} from "../../excellence-ingenierie/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function ExcellencePageEs() {
  return <ExcellencePage forcedLocale="es" />;
}
