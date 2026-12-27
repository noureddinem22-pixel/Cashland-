import FinishPage, {
  generateMetadata as baseMetadata,
} from "../../finition-experte/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function FinishPageEs() {
  return <FinishPage forcedLocale="es" />;
}
