import OrganizationPage, {
  generateMetadata as baseMetadata,
} from "../../organisation-totale/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function OrganizationPageEs() {
  return <OrganizationPage forcedLocale="es" />;
}
