import AuditPage, {
  generateMetadata as baseMetadata,
} from "../../audit-finalisation/page.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return baseMetadata({ forcedLocale: "pt" });
}

export default function AuditPagePt() {
  return <AuditPage forcedLocale="pt" />;
}
