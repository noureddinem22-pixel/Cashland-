import TemplatePage, {
  generateMetadata as baseMetadata,
} from "../../gabarit-rapport-projet/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function TemplatePageEs() {
  return <TemplatePage forcedLocale="es" />;
}
