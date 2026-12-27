import BuildPage, {
  generateMetadata as baseMetadata,
} from "../../construire-one-universe/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function BuildPagePt() {
  return <BuildPage forcedLocale="pt" />;
}
