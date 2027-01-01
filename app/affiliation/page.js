import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { AFFILIATION_PATH, getAffiliationCopy } from "../../lib/affiliation.js";
import LocaleSwitcher from "../locale-switcher.js";
import FunnelTracker, { FunnelLink } from "../funnel-tracker.js";
import PricingFooterLink from "../pricing-footer-link.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const copy = getAffiliationCopy(locale);
  const ogLocale =
    locale === "en" ? "en_US" : locale === "ar" || locale === "dz" ? "ar_DZ" : "fr_FR";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: AFFILIATION_PATH },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: AFFILIATION_PATH,
      siteName: "DAHKA IA",
      locale: ogLocale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: copy.metaTitle,
      description: copy.metaDescription,
    },
  };
}

export default async function AffiliationPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getAffiliationCopy(locale);

  return (
    <main id="contenu" tabIndex={-1}
      className="shell marketing"
      lang={locale === "dz" ? "ar-DZ" : locale}
      dir={getLocaleDirection(locale)}
    >
      <header className="top">
        <Link className="brand" href="/">
          {messages.brand}
        </Link>
        <div className="top-actions">
          <LocaleSwitcher />
          <Link className="plan-cta secondary" href="/commerce-guardian">
            Commerce Guardian
          </Link>
        </div>
      </header>

      <FunnelTracker event="affiliation_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink event="affiliation_partner_click" className="plan-cta" href="/partenaires">
            {copy.ctaPartner}
          </FunnelLink>
          <FunnelLink
            event="affiliation_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian"
          >
            {copy.ctaTest}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="affiliation-how">
          <h2 id="affiliation-how">{copy.howTitle}</h2>
          <ol>
            {copy.howSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="mn-panel" aria-labelledby="affiliation-conditions">
          <h2 id="affiliation-conditions">{copy.conditionsTitle}</h2>
          <p>{copy.conditionsBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="affiliation-disclosure">
          <h2 id="affiliation-disclosure">{copy.disclosureTitle}</h2>
          <p>{copy.disclosureBody}</p>
          <div className="marketing-cta-row">
            <FunnelLink
              event="affiliation_disclosure_click"
              className="plan-cta secondary"
              href="/transparence-affiliation"
            >
              {copy.ctaDisclosure}
            </FunnelLink>
          </div>
        </section>

        <section className="mn-panel" aria-labelledby="affiliation-honest">
          <h2 id="affiliation-honest">{copy.honestTitle}</h2>
          <p>{copy.honestBody}</p>
        </section>
      </article>

      <footer className="foot">
        <span>{copy.footerNote}</span>
        {" · "}
        <Link className="foot-link" href="/">
          {copy.backHome}
        </Link>
        {" · "}
        <Link className="foot-link" href="/partenaires">
          Partenaires
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-exchange">
          DAHKA Exchange
        </Link>
        {" · "}
        <Link className="foot-link" href="/generer-fonds">
          Générer des fonds
        </Link>
        {" · "}
        <Link className="foot-link" href="/transparence-affiliation">
          Transparence affiliation
        </Link>
        {" · "}
        <Link className="foot-link" href="/services">
          {copy.backServices}
        </Link>
              {" · "}
        <Link className="foot-link" href="/systeme-revenus">
          Système revenus
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
