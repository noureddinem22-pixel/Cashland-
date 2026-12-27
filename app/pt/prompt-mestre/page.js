import PromptPage, {
  generateMetadata as baseMetadata,
} from "../../prompt-maitre/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function PromptPagePt() {
  return <PromptPage forcedLocale="pt" />;
}
