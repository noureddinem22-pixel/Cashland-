import PricingPage, {
  generateMetadata as baseMetadata,
} from "../../pricing/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

// Props are forwarded so ?currency= and the checkout return status keep working.
export default function PricingPagePt(props) {
  return <PricingPage {...props} forcedLocale="pt" />;
}
