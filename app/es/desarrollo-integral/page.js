import DevPage, {
  generateMetadata as baseMetadata,
} from "../../developpement-integral/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function DevPageEs() {
  return <DevPage forcedLocale="es" />;
}
