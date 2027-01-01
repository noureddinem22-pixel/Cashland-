import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  REVIEW_ES_PATH,
  REVIEW_CHECKPOINTS,
  REVIEW_PATH,
  REVIEW_PT_PATH,
  getReviewCopy,
  summarizeReview,
} from "../../lib/revue-experte-finale.js";
import LocaleSwitcher from "../locale-switcher.js";
import FunnelTracker, { FunnelLink } from "../funnel-tracker.js";
import PricingFooterLink from "../pricing-footer-link.js";

export const dynamic = "force-dynamic";

async function currentLocale(forcedLocale) {
  if (forcedLocale) return forcedLocale;
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const copy = getReviewCopy(locale);
  const canonical =
    locale === "es" ? REVIEW_ES_PATH : locale === "pt" ? REVIEW_PT_PATH : REVIEW_PATH;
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
        fr: REVIEW_PATH,
        es: REVIEW_ES_PATH,
        pt: REVIEW_PT_PATH,
        "x-default": REVIEW_PATH,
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

export default async function ReviewPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getReviewCopy(locale);
  const summary = summarizeReview();

  return (
    <main
      id="contenu"
      tabIndex={-1}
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

      <FunnelTracker event="revue_experte_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="revue_experte_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="revue_experte_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="revue_experte_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="revue_experte_universe_click"
            className="plan-cta secondary"
            href="/dahka-one-universe"
          >
            {copy.ctaUniverse}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="review-summary">
          <h2 id="review-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.checkpoints} {copy.checkpointsLabel} ·{" "}
            {summary.byStatus.proven} {copy.statuses.proven} ·{" "}
            {summary.byStatus.prepared} {copy.statuses.prepared} ·{" "}
            {summary.byStatus.blocked} {copy.statuses.blocked} ·{" "}
            {summary.readinessPct} %{" "}
            {copy.readinessLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="review-checkpoints">
          <h2 id="review-checkpoints">{copy.checkpointsTitle}</h2>
          <p>{copy.checkpointsBody}</p>
          <ul>
            {REVIEW_CHECKPOINTS.map((entry) => (
              <li key={entry.id}>
                {entry.href ? (
                  <FunnelLink event="revue_experte_item_click" href={entry.href}>
                    {copy.checkpoints[entry.id]}
                  </FunnelLink>
                ) : (
                  copy.checkpoints[entry.id]
                )}{" "}
                — {copy.statuses[entry.status]}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="review-tomorrow">
          <h2 id="review-tomorrow">{copy.tomorrowTitle}</h2>
          <p>{copy.tomorrowBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="review-honest">
          <h2 id="review-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/prompt-maitre">
          PROMPT MAÎTRE
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-one-universe">
          DAHKA ONE UNIVERSE
        </Link>
        {" · "}
        <FunnelLink event="revue_experte_disclosure_click" href="/affiliation">
          Affiliation
        </FunnelLink>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
