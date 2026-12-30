import TemplatePage, {
  generateMetadata as baseMetadata,
} from "../../gabarit-rapport-projet/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function TemplatePagePt() {
  return <TemplatePage forcedLocale="pt" />;
}
