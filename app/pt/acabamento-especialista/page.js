import FinishPage, {
  generateMetadata as baseMetadata,
} from "../../finition-experte/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function FinishPagePt() {
  return <FinishPage forcedLocale="pt" />;
}
