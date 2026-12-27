import MissionPage, {
  generateMetadata as baseMetadata,
} from "../../master-engineering-mission/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function MissionPagePt() {
  return <MissionPage forcedLocale="pt" />;
}
