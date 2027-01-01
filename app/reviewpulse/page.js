import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getReviewPulseCopy } from "../../lib/reviewpulse/engine.js";
import {
  buildReviewPulseJsonLd,
  serializeJsonLd,
} from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";
import LocaleSwitcher from "../locale-switcher.js";
import MarketingTracker from "../marketing-tracker.js";
import ReviewPulseClient from "./reviewpulse-client.js";
import PricingFooterLink from "../pricing-footer-link.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const copy = getReviewPulseCopy(locale);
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
    alternates: { canonical: "/reviewpulse" },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: "/reviewpulse",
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

export default async function ReviewPulsePage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getReviewPulseCopy(locale);
  const jsonLd = buildReviewPulseJsonLd({
    siteUrl: getSiteUrl(),
    locale,
  });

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
          <Link className="plan-cta secondary" href="/services#devis">
            {messages.services.cta}
          </Link>
        </div>
      </header>

      <MarketingTracker page="reviewpulse" locale={locale} />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>

        <ReviewPulseClient locale={locale} />

        <div className="marketing-cta-row">
          <Link className="plan-cta secondary" href="/services#devis">
            {copy.backServices}
          </Link>
          <Link className="plan-cta secondary" href="/">
            {copy.backHome}
          </Link>
        </div>
      </article>

      <footer className="foot">
        <span>{copy.footerNote}</span>
        {" · "}
        <Link className="foot-link" href="/services">
          {messages.footer.services}
        </Link>
        {" · "}
        <Link className="foot-link" href="/mentions-legales">
          {messages.footer.legal}
        </Link>
        {" · "}
        <Link className="foot-link" href="/confidentialite">
          {messages.footer.privacy}
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
