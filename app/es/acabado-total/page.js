import FinitionPage, {
  generateMetadata as baseMetadata,
} from "../../finition-totale/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function FinitionPageEs() {
  return <FinitionPage forcedLocale="es" />;
}
