import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { EXCHANGE_PATH, getExchangeCopy } from "../../lib/exchange.js";
import { PILOT_HREF } from "../../lib/commerce-guardian/example.js";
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
  const copy = getExchangeCopy(locale);
  const ogLocale =
    locale === "en" ? "en_US" : locale === "ar" || locale === "dz" ? "ar_DZ" : "fr_FR";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: EXCHANGE_PATH },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: EXCHANGE_PATH,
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

export default async function DahkaExchangePage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getExchangeCopy(locale);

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

      <FunnelTracker event="exchange_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink event="exchange_merchant_click" className="plan-cta" href={PILOT_HREF}>
            {copy.ctaMerchant}
          </FunnelLink>
          <FunnelLink
            event="exchange_agency_click"
            className="plan-cta secondary"
            href="/partenaires"
          >
            {copy.ctaAgency}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="exchange-merchant">
          <h2 id="exchange-merchant">{copy.merchantTitle}</h2>
          <ol>
            {copy.merchantSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div className="marketing-cta-row">
            <FunnelLink event="exchange_test_click" className="plan-cta" href="/commerce-guardian">
              {copy.ctaTest}
            </FunnelLink>
            <Link className="plan-cta secondary" href="/badge-dahka-score">
              Badge DAHKA Score
            </Link>
          </div>
        </section>

        <section className="mn-panel" aria-labelledby="exchange-agency">
          <h2 id="exchange-agency">{copy.agencyTitle}</h2>
          <ol>
            {copy.agencySteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="mn-panel" aria-labelledby="exchange-model">
          <h2 id="exchange-model">{copy.modelTitle}</h2>
          <p>{copy.modelBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="exchange-honest">
          <h2 id="exchange-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/commerce-guardian">
          Commerce Guardian
        </Link>
        {" · "}
        <Link className="foot-link" href="/partenaires">
          Partenaires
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
