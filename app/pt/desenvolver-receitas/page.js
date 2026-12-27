import RevenusPage, {
  generateMetadata as baseMetadata,
} from "../../developper-revenus/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function RevenusPagePt() {
  return <RevenusPage forcedLocale="pt" />;
}
