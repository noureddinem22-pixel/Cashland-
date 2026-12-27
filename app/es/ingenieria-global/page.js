import GlobalMasterPage, {
  generateMetadata as baseMetadata,
} from "../../ingenierie-globale/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function GlobalMasterPageEs() {
  return <GlobalMasterPage forcedLocale="es" />;
}
