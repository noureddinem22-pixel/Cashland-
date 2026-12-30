import FinishPage, {
  generateMetadata as baseMetadata,
} from "../../finition-experte/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function FinishPageEs() {
  return <FinishPage forcedLocale="es" />;
}
