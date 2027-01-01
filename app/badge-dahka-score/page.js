import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getBadgeCopy, buildBadge } from "../../lib/commerce-guardian/badge.js";
import {
  EXAMPLE_REPORT_HREF,
  PILOT_HREF,
  buildExampleReport,
} from "../../lib/commerce-guardian/example.js";
import { getSiteUrl } from "../../lib/site.js";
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
  const copy = getBadgeCopy(locale);
  const ogLocale =
    locale === "en" ? "en_US" : locale === "ar" || locale === "dz" ? "ar_DZ" : "fr_FR";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: "/badge-dahka-score" },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: "/badge-dahka-score",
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

export default async function BadgeDahkaScorePage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getBadgeCopy(locale);
  const example = buildExampleReport(locale);
  const exampleBadge = buildBadge({
    score: example.score,
    label: example.label,
    locale,
    origin: getSiteUrl(),
  });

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

      <FunnelTracker event="badge_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink event="badge_test_click" className="plan-cta" href="/commerce-guardian">
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink event="pilot_click" className="plan-cta secondary" href={PILOT_HREF}>
            {copy.ctaPilot}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="badge-example">
          <h2 id="badge-example">{copy.exampleTitle}</h2>
          {exampleBadge.ok ? (
            // eslint-disable-next-line @next/next/no-img-element -- SVG data-URI généré localement, aucune ressource externe.
            <img
              dir="ltr"
              src={exampleBadge.imgSrc}
              alt={exampleBadge.altText}
              width={320}
              height={96}
            />
          ) : null}
          <p className="muted">{copy.exampleNote}</p>
          <p>
            <Link className="foot-link" href={EXAMPLE_REPORT_HREF}>
              {copy.exampleTitle} — Commerce Guardian
            </Link>
          </p>
        </section>

        <section className="mn-panel" aria-labelledby="badge-how">
          <h2 id="badge-how">{copy.howTitle}</h2>
          <ol>
            <li>{copy.howStep1}</li>
            <li>{copy.howStep2}</li>
            <li>{copy.howStep3}</li>
          </ol>
        </section>

        <section className="mn-panel" aria-labelledby="badge-honest">
          <h2 id="badge-honest">{copy.honestTitle}</h2>
          <p>{copy.honestBody}</p>
          <div className="marketing-cta-row">
            <FunnelLink event="badge_test_click" className="plan-cta" href="/commerce-guardian">
              {copy.ctaTest}
            </FunnelLink>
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
        <Link className="foot-link" href="/commerce-guardian">
          Commerce Guardian
        </Link>
        {" · "}
        <Link className="foot-link" href="/services">
          {copy.backServices}
        </Link>
        {" · "}
        <Link className="foot-link" href="/guides">
          Guides
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-exchange">
          DAHKA Exchange
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
