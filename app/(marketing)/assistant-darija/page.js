import MarketingPage, { marketingMetadata } from "../../marketing-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return marketingMetadata("assistantDarija");
}

export default function Page() {
  return <MarketingPage pageKey="assistantDarija" />;
}
