import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  TRUST_PASSPORT_ES_PATH,
  TRUST_PASSPORT_PATH,
  TRUST_PASSPORT_PT_PATH,
  getTrustPassportCopy,
} from "../../lib/trust-passport.js";
import LocaleSwitcher from "../locale-switcher.js";
import FunnelTracker, { FunnelLink } from "../funnel-tracker.js";
import PassportClient from "./passport-client.js";
import PricingFooterLink from "../pricing-footer-link.js";

export const dynamic = "force-dynamic";

async function currentLocale(forcedLocale) {
  if (forcedLocale) return forcedLocale;
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const copy = getTrustPassportCopy(locale);
  const canonical =
    locale === "es"
      ? TRUST_PASSPORT_ES_PATH
      : locale === "pt"
        ? TRUST_PASSPORT_PT_PATH
        : TRUST_PASSPORT_PATH;
  const ogLocale =
    locale === "en"
      ? "en_US"
      : locale === "ar" || locale === "dz"
        ? "ar_DZ"
        : locale === "es"
          ? "es_ES"
          : locale === "pt"
            ? "pt_PT"
            : "fr_FR";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: {
      canonical,
      languages: {
        fr: TRUST_PASSPORT_PATH,
        es: TRUST_PASSPORT_ES_PATH,
        pt: TRUST_PASSPORT_PT_PATH,
        "x-default": TRUST_PASSPORT_PATH,
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: canonical,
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

export default async function TrustPassportPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(
    locale === "es" || locale === "pt" ? "fr" : locale,
  );
  const copy = getTrustPassportCopy(locale);
  const defaultLanguage = ["fr", "en", "ar", "es", "pt"].includes(locale)
    ? locale
    : "fr";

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
          <Link className="plan-cta secondary" href="/generer-fonds">
            {copy.ctaFonds}
          </Link>
        </div>
      </header>

      <FunnelTracker event="passport_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>

        <PassportClient copy={copy} defaultLanguage={defaultLanguage} />

        <section className="mn-panel" aria-labelledby="passport-honest">
          <h2 id="passport-honest">{copy.honestTitle}</h2>
          <p>{copy.honestBody}</p>
          <div className="marketing-cta-row">
            <FunnelLink
              event="passport_fonds_click"
              className="plan-cta secondary"
              href="/generer-fonds"
            >
              {copy.ctaFonds}
            </FunnelLink>
            <Link className="plan-cta secondary" href="/systeme-revenus">
              Système revenus
            </Link>
            <Link className="plan-cta secondary" href="/badge-dahka-score">
              Badge DAHKA Score
            </Link>
            <Link className="plan-cta secondary" href="/dahka-exchange">
              DAHKA Exchange
            </Link>
          </div>
        </section>
      </article>

      <footer className="foot">
        <span>{copy.footerNote}</span>
        {" · "}
        <Link className="foot-link" href="/">
          {copy.backHome}
        </Link>
        {" · "}
        <Link className="foot-link" href="/generer-fonds">
          {copy.ctaFonds}
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-one-universe">
          DAHKA ONE UNIVERSE
        </Link>
        {" · "}
        <Link className="foot-link" href="/entreprises">
          Entreprises
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
