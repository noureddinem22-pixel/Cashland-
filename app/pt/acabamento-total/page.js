import FinitionPage, {
  generateMetadata as baseMetadata,
} from "../../finition-totale/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function FinitionPagePt() {
  return <FinitionPage forcedLocale="pt" />;
}
