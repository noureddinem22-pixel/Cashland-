import MarketingPage, { marketingMetadata } from "../../marketing-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return marketingMetadata("chatbotFrancais");
}

export default function Page() {
  return <MarketingPage pageKey="chatbotFrancais" />;
}
