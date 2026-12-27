import ReviewPage, {
  generateMetadata as baseMetadata,
} from "../../revue-experte-finale/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function ReviewPagePt() {
  return <ReviewPage forcedLocale="pt" />;
}
