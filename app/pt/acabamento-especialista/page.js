import FinishPage, {
  generateMetadata as baseMetadata,
} from "../../finition-experte/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function FinishPagePt() {
  return <FinishPage forcedLocale="pt" />;
}
