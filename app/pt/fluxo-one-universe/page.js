import FlowPage, {
  generateMetadata as baseMetadata,
} from "../../flux-one-universe/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function FlowPagePt() {
  return <FlowPage forcedLocale="pt" />;
}
