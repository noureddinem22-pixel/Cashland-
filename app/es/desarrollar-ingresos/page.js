import RevenusPage, {
  generateMetadata as baseMetadata,
} from "../../developper-revenus/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function RevenusPageEs() {
  return <RevenusPage forcedLocale="es" />;
}
