import ImplementationPage, {
  generateMetadata as baseMetadata,
} from "../../systemes-mise-en-oeuvre/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function ImplementationPagePt() {
  return <ImplementationPage forcedLocale="pt" />;
}
