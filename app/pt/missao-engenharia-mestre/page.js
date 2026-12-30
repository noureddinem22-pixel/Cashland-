import MissionPage, {
  generateMetadata as baseMetadata,
} from "../../master-engineering-mission/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function MissionPagePt() {
  return <MissionPage forcedLocale="pt" />;
}
