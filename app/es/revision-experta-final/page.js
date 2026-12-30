import ReviewPage, {
  generateMetadata as baseMetadata,
} from "../../revue-experte-finale/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function ReviewPageEs() {
  return <ReviewPage forcedLocale="es" />;
}
