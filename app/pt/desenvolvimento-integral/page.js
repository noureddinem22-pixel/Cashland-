import DevPage, {
  generateMetadata as baseMetadata,
} from "../../developpement-integral/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function DevPagePt() {
  return <DevPage forcedLocale="pt" />;
}
