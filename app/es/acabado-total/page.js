import FinitionPage, {
  generateMetadata as baseMetadata,
} from "../../finition-totale/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function FinitionPageEs() {
  return <FinitionPage forcedLocale="es" />;
}
