import TrustPassportPage, {
  generateMetadata as baseMetadata,
} from "../../trust-passport/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function PassaporteConfiancaPagePt() {
  return <TrustPassportPage forcedLocale="pt" />;
}
