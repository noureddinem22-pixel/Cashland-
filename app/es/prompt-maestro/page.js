import PromptPage, {
  generateMetadata as baseMetadata,
} from "../../prompt-maitre/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function PromptPageEs() {
  return <PromptPage forcedLocale="es" />;
}
