import FullDevPage, {
  generateMetadata as baseMetadata,
} from "../../full-development/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function FullDevPagePt() {
  return <FullDevPage forcedLocale="pt" />;
}
