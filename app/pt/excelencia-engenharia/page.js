import ExcellencePage, {
  generateMetadata as baseMetadata,
} from "../../excellence-ingenierie/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function ExcellencePagePt() {
  return <ExcellencePage forcedLocale="pt" />;
}
