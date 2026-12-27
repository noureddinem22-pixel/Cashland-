import TrustPassportPage, {
  generateMetadata as baseMetadata,
} from "../../trust-passport/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function PasaporteConfianzaPageEs() {
  return <TrustPassportPage forcedLocale="es" />;
}
