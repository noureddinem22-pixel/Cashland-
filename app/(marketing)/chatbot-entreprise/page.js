import MarketingPage, { marketingMetadata } from "../../marketing-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return marketingMetadata("chatbotEntreprise");
}

export default function Page() {
  return <MarketingPage pageKey="chatbotEntreprise" />;
}
