import BuildPage, {
  generateMetadata as baseMetadata,
} from "../../construire-one-universe/page.js";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function BuildPagePt() {
  return <BuildPage forcedLocale="pt" />;
}
