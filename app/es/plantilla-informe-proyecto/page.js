import TemplatePage, {
  generateMetadata as baseMetadata,
} from "../../gabarit-rapport-projet/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function TemplatePageEs() {
  return <TemplatePage forcedLocale="es" />;
}
