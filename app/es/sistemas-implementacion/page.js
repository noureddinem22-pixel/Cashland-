import ImplementationPage, {
  generateMetadata as baseMetadata,
} from "../../systemes-mise-en-oeuvre/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function ImplementationPageEs() {
  return <ImplementationPage forcedLocale="es" />;
}
