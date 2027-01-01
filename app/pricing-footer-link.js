import Link from "next/link";
import { headers } from "next/headers";
import { CONTENT_LOCALES } from "../lib/i18n/translated-routes.js";
import { moneyPageLink } from "../lib/i18n/money-page.js";

// The language comes from the path, not the cookie: a reader on /pt/... must
// land on /pt/precos, and a crawler on a French page must reach /pricing.
export default async function PricingFooterLink({ className = "foot-link" }) {
  const headerStore = await headers();
  const fromPath = headerStore.get("x-dahka-path-locale");
  const locale = CONTENT_LOCALES.includes(fromPath) ? fromPath : "fr";
  const { href, label } = moneyPageLink(locale);

  return (
    <Link className={className} href={href}>
      {label}
    </Link>
  );
}
