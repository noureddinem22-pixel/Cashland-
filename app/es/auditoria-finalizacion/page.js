import AuditPage, {
  generateMetadata as baseMetadata,
} from "../../audit-finalisation/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "es" });
}

export default function AuditPageEs() {
  return <AuditPage forcedLocale="es" />;
}
