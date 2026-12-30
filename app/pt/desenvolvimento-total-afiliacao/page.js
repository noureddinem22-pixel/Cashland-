import DevTotalPage, {
  generateMetadata as baseMetadata,
} from "../../developpement-total-affiliation/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function DevTotalPagePt() {
  return <DevTotalPage forcedLocale="pt" />;
}
