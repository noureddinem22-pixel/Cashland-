import RevenusPage, {
  generateMetadata as baseMetadata,
} from "../../developper-revenus/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function RevenusPageEs() {
  return <RevenusPage forcedLocale="es" />;
}
