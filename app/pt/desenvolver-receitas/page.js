import RevenusPage, {
  generateMetadata as baseMetadata,
} from "../../developper-revenus/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function RevenusPagePt() {
  return <RevenusPage forcedLocale="pt" />;
}
