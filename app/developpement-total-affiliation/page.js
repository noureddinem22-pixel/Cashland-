import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  AFFILIATION_PATH,
  APP_WEBSITES,
  DEV_TOTAL_ES_PATH,
  DEV_TOTAL_PATH,
  DEV_TOTAL_PT_PATH,
  getDevTotalCopy,
  summarizeDevTotal,
} from "../../lib/dev-total-affiliation.js";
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
  const copy = getDevTotalCopy(locale);
  const canonical =
    locale === "es"
      ? DEV_TOTAL_ES_PATH
      : locale === "pt"
        ? DEV_TOTAL_PT_PATH
        : DEV_TOTAL_PATH;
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
        fr: DEV_TOTAL_PATH,
        es: DEV_TOTAL_ES_PATH,
        pt: DEV_TOTAL_PT_PATH,
        "x-default": DEV_TOTAL_PATH,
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

export default async function DevTotalPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getDevTotalCopy(locale);
  const summary = summarizeDevTotal();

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

      <FunnelTracker event="dev_total_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="dev_total_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="dev_total_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="dev_total_affiliation_click"
            className="plan-cta secondary"
            href={AFFILIATION_PATH}
          >
            {copy.ctaAffiliation}
          </FunnelLink>
          <FunnelLink
            event="dev_total_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="dev-total-summary">
          <h2 id="dev-total-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.applications} {copy.appsLabel} · {summary.linkedWebsites}{" "}
            {copy.websitesLabel} · {summary.readinessPct} %{" "}
            {copy.readinessLabel} · {summary.provenCriteria}/
            {summary.totalCriteria} {copy.criteriaLabel} · 0,00 €{" "}
            {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="dev-total-apps">
          <h2 id="dev-total-apps">{copy.appsTitle}</h2>
          <p>{copy.appsBody}</p>
          <ul>
            {APP_WEBSITES.map((entry) => (
              <li key={entry.id}>
                {entry.path ? (
                  <FunnelLink event="dev_total_app_click" href={entry.path}>
                    {entry.name}
                  </FunnelLink>
                ) : (
                  entry.name
                )}{" "}
                — {copy.statuses[entry.status]} · {entry.proven}/14{" "}
                {copy.criteriaWord} ·{" "}
                {copy.affiliationStatuses[entry.affiliation]}
              </li>
            ))}
          </ul>
        </section>

        <section className="mn-panel" aria-labelledby="dev-total-affiliation">
          <h2 id="dev-total-affiliation">{copy.affiliationTitle}</h2>
          <p>{copy.affiliationBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="dev-total-gates">
          <h2 id="dev-total-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="dev-total-honest">
          <h2 id="dev-total-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/dahka-one-universe">
          DAHKA ONE UNIVERSE
        </Link>
        {" · "}
        <Link className="foot-link" href="/generer-fonds">
          Générer des fonds
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
