import DevTotalPage, {
  generateMetadata as baseMetadata,
} from "../../developpement-total-affiliation/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function DevTotalPagePt() {
  return <DevTotalPage forcedLocale="pt" />;
}
