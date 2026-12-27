import Link from "next/link";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { getLegalConfig } from "../../lib/legal/config.js";
import {
  legalDirection,
  legalHtmlLang,
  resolveLegalLocale,
} from "../../lib/legal/locale.js";
import { legalMessages } from "../../lib/legal/messages.js";
import PricingLocaleSwitcher from "../pricing/pricing-locale-switcher.js";

export const dynamic = "force-dynamic";

export default async function LegalLayout({ children }) {
  const legal = getLegalConfig();
  if (!legal.configured) notFound();

  const [requestCookies, requestHeaders] = await Promise.all([
    cookies(),
    headers(),
  ]);
  const locale = resolveLegalLocale(requestCookies, requestHeaders);
  const copy = legalMessages(locale).layout;

  return (
    <main id="contenu" tabIndex={-1}
      className="shell legal"
      dir={legalDirection(locale)}
      lang={legalHtmlLang(locale)}
    >
      <header className="top">
        <Link className="brand" href="/">
          DAHKA + AI
        </Link>
        <div className="top-actions">
          <PricingLocaleSwitcher locale={locale} label={copy.localeLabel} />
          <span className="pill">{copy.pill}</span>
        </div>
      </header>

      <nav className="legal-nav" aria-label={copy.navLabel}>
        <Link href="/mentions-legales">{copy.mentions}</Link>
        <Link href="/cgv">{copy.cgv}</Link>
        <Link href="/confidentialite">{copy.privacy}</Link>
        <Link href="/contact">{copy.contact}</Link>
        <Link href="/transparence-affiliation">{copy.affiliate}</Link>
        <Link href="/pricing">{copy.pricing}</Link>
      </nav>

      {children}

      <footer className="foot">
        {legal.name} — {legal.email}
      </footer>
    </main>
  );
}
