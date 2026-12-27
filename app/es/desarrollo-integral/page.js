import DevPage, {
  generateMetadata as baseMetadata,
} from "../../developpement-integral/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function DevPageEs() {
  return <DevPage forcedLocale="es" />;
}
