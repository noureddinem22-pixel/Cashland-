import MissionPage, {
  generateMetadata as baseMetadata,
} from "../../master-engineering-mission/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function MissionPageEs() {
  return <MissionPage forcedLocale="es" />;
}
