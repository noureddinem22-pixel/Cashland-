import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getRoasCopy } from "../../lib/roas/copy.js";
import {
  buildRoasJsonLd,
  serializeJsonLd,
} from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";
import LocaleSwitcher from "../locale-switcher.js";
import MarketingTracker from "../marketing-tracker.js";
import RoasClient from "./roas-client.js";
import PricingFooterLink from "../pricing-footer-link.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const copy = getRoasCopy(locale);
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
    alternates: { canonical: "/roas" },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: "/roas",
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

export default async function RoasPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getRoasCopy(locale);
  const jsonLd = buildRoasJsonLd({ siteUrl: getSiteUrl(), locale });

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
            {messages.footer.apps}
          </Link>
        </div>
      </header>

      <MarketingTracker page="roas" locale={locale} />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>

        <RoasClient locale={locale} />

        <section className="vt-faq" aria-labelledby="roas-faq-title">
          <h2 id="roas-faq-title">{copy.faqTitle}</h2>
          {copy.faq.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </section>

        <div className="marketing-cta-row">
          <Link className="plan-cta secondary" href="/marge">
            {copy.backMargin}
          </Link>
          <Link className="plan-cta secondary" href="/tva">
            {copy.backVat}
          </Link>
          <Link className="plan-cta secondary" href="/services#devis">
            {copy.backServices}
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
        <Link className="foot-link" href="/marge">
          {copy.backMargin}
        </Link>
        {" · "}
        <Link className="foot-link" href="/tva">
          {copy.backVat}
        </Link>
        {" · "}
        <Link className="foot-link" href="/outils">
          {copy.backTools}
        </Link>
        {" · "}
        <Link className="foot-link" href="/apps">
          {messages.footer.apps}
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
