import SchemaPage, {
  generateMetadata as baseMetadata,
} from "../../schema-architecture/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function SchemaPagePt() {
  return <SchemaPage forcedLocale="pt" />;
}
