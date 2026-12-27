import TemplatePage, {
  generateMetadata as baseMetadata,
} from "../../gabarit-rapport-projet/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function TemplatePagePt() {
  return <TemplatePage forcedLocale="pt" />;
}
