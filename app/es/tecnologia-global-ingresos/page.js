import GlobalMoneyMakingPage, {
  generateMetadata as baseMetadata,
} from "../../global-money-making/page.js";

// Ruta española dedicada: contenido real ES, hreflang recíproco FR/ES/PT.
export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function TecnologiaGlobalIngresosPageEs() {
  return <GlobalMoneyMakingPage forcedLocale="es" />;
}
