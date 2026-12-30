import GlobalMoneyMakingPage, {
  generateMetadata as baseMetadata,
} from "../../global-money-making/page.js";

// Rota portuguesa dedicada: conteúdo real PT, hreflang recíproco FR/ES/PT.
export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function TecnologiaGlobalReceitasPagePt() {
  return <GlobalMoneyMakingPage forcedLocale="pt" />;
}
