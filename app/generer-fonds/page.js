import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { FONDS_PATH, getFondsCopy } from "../../lib/fonds.js";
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
  const copy = getFondsCopy(locale);
  const ogLocale =
    locale === "en" ? "en_US" : locale === "ar" || locale === "dz" ? "ar_DZ" : "fr_FR";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: FONDS_PATH },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: FONDS_PATH,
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

export default async function GenererFondsPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getFondsCopy(locale);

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

      <FunnelTracker event="fonds_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="fonds_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="fonds_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="fonds_partner_click"
            className="plan-cta secondary"
            href="/partenaires"
          >
            {copy.ctaPartner}
          </FunnelLink>
        </div>

        <section aria-labelledby="fonds-channels">
          <h2 id="fonds-channels">{copy.channelsTitle}</h2>
          {copy.channels.map((channel) => (
            <section
              key={channel.id}
              className="mn-panel"
              aria-labelledby={`fonds-${channel.id}`}
            >
              <h3 id={`fonds-${channel.id}`}>{channel.name}</h3>
              <p>
                <strong>{copy.stateLabel} :</strong> {channel.state}
              </p>
              <p>
                <strong>{copy.triggerLabel} :</strong> {channel.trigger}
              </p>
              <div className="marketing-cta-row">
                <Link className="plan-cta secondary" href={channel.href}>
                  {channel.cta}
                </Link>
              </div>
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="fonds-honest">
          <h2 id="fonds-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/affiliation">
          Affiliation
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-exchange">
          DAHKA Exchange
        </Link>
        {" · "}
        <Link className="foot-link" href="/partenaires">
          Partenaires
        </Link>
        {" · "}
        <Link className="foot-link" href="/flux-financier">
          Flux financier
        </Link>
        {" · "}
        <Link className="foot-link" href="/systeme-revenus">
          Système revenus
        </Link>
        {" · "}
        <Link className="foot-link" href="/services">
          {copy.backServices}
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
