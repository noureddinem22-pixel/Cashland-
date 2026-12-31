import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getNexusCopy } from "../../lib/nexus/copy.js";
import {
  buildNexusJsonLd,
  serializeJsonLd,
} from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";
import LocaleSwitcher from "../locale-switcher.js";
import MarketingTracker from "../marketing-tracker.js";
import NexusClient from "./nexus-client.js";
import CashAppsLinks from "../cash-apps-links.js";
import FunnelTracker, { FunnelLink } from "../funnel-tracker.js";
import { getCashApps } from "../../lib/cash-apps.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const copy = getNexusCopy(locale);
  const ogLocale =
    locale === "en"
      ? "en_US"
      : locale === "ar"
        ? "ar_SA"
        : locale === "dz"
          ? "ar_DZ"
          : "fr_FR";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: "/nexus-business-ai" },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: "/nexus-business-ai",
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

export default async function NexusBusinessPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getNexusCopy(locale);
  const jsonLd = buildNexusJsonLd({ siteUrl: getSiteUrl(), locale });

  return (
    <main id="contenu" tabIndex={-1}
      className="shell marketing"
      lang={locale === "dz" ? "ar-DZ" : locale}
      dir={getLocaleDirection(locale)}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <header className="top">
        <Link className="brand" href="/">
          {messages.brand}
        </Link>
        <div className="top-actions">
          <LocaleSwitcher />
          <Link className="plan-cta secondary" href="/apps">
            {copy.backApps}
          </Link>
        </div>
      </header>

      <MarketingTracker page="nexus-business-ai" locale={locale} />
      <FunnelTracker event="business_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>

        <NexusClient locale={locale} />

        <section className="vt-faq" aria-labelledby="nx-offer-title">
          <h2 id="nx-offer-title">{copy.offerTitle}</h2>
          <p>{copy.offer}</p>
          <div className="marketing-cta-row">
            <FunnelLink event="business_quote_click" className="plan-cta" href="/services#devis">
              {getCashApps(locale).quoteCta}
            </FunnelLink>
          </div>
        </section>

        <CashAppsLinks locale={locale} currentId="nexus-business-ai" />

        <section className="vt-faq" aria-labelledby="nx-faq-title">
          <h2 id="nx-faq-title">{copy.faqTitle}</h2>
          {copy.faq.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </section>

        <div className="marketing-cta-row">
          <Link className="plan-cta secondary" href="/outils">
            {copy.backTools}
          </Link>
          <Link className="plan-cta secondary" href="/services#devis">
            {copy.backServices}
          </Link>
          <Link className="plan-cta secondary" href="/pricing">
            {messages.marketing.nav.pricing}
          </Link>
        </div>
      </article>

      <footer className="foot">
        <span>{copy.footerNote}</span>
        {" · "}
        <Link className="foot-link" href="/">
          {copy.backHome}
        </Link>
        {" · "}
        <Link className="foot-link" href="/outils">
          {copy.backTools}
        </Link>
        {" · "}
        <Link className="foot-link" href="/apps">
          {copy.backApps}
        </Link>
        {" · "}
        <Link className="foot-link" href="/services">
          {copy.backServices}
        </Link>
      </footer>
    </main>
  );
}
