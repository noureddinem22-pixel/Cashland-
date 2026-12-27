import DevTotalPage, {
  generateMetadata as baseMetadata,
} from "../../developpement-total-affiliation/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function DevTotalPageEs() {
  return <DevTotalPage forcedLocale="es" />;
}
