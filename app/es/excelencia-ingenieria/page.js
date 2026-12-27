import ExcellencePage, {
  generateMetadata as baseMetadata,
} from "../../excellence-ingenierie/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function ExcellencePageEs() {
  return <ExcellencePage forcedLocale="es" />;
}
