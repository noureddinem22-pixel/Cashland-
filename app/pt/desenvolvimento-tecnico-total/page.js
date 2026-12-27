import DevTechPage, {
  generateMetadata as baseMetadata,
} from "../../dev-technique-total/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function DevTechPagePt() {
  return <DevTechPage forcedLocale="pt" />;
}
