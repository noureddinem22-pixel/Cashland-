import FullDevPage, {
  generateMetadata as baseMetadata,
} from "../../full-development/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function FullDevPageEs() {
  return <FullDevPage forcedLocale="es" />;
}
