import FlowPage, {
  generateMetadata as baseMetadata,
} from "../../flux-one-universe/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function FlowPageEs() {
  return <FlowPage forcedLocale="es" />;
}
