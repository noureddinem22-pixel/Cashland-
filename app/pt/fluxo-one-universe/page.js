import FlowPage, {
  generateMetadata as baseMetadata,
} from "../../flux-one-universe/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function FlowPagePt() {
  return <FlowPage forcedLocale="pt" />;
}
