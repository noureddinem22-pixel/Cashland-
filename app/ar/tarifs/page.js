import PricingPage, {
  generateMetadata as baseMetadata,
} from "../../pricing/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "ar" });
}

// Props are forwarded so ?currency= and the checkout return status still work:
// a wrapper that only forced the language silently dropped every query string.
export default function PricingPageLocalized(props) {
  return <PricingPage {...props} forcedLocale="ar" />;
}
