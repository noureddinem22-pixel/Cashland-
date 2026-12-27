import BuildPage, {
  generateMetadata as baseMetadata,
} from "../../construire-one-universe/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function BuildPageEs() {
  return <BuildPage forcedLocale="es" />;
}
