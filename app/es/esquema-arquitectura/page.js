import SchemaPage, {
  generateMetadata as baseMetadata,
} from "../../schema-architecture/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function SchemaPageEs() {
  return <SchemaPage forcedLocale="es" />;
}
