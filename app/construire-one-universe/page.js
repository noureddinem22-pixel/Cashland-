import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  BUILD_STEPS,
  BUILD_ES_PATH,
  BUILD_PATH,
  
  
  BUILD_PT_PATH,
  getBuildCopy,
  summarizeBuild,
} from "../../lib/construire-one-universe.js";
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
  const copy = getBuildCopy(locale);
  const canonical =
    locale === "es" ? BUILD_ES_PATH : locale === "pt" ? BUILD_PT_PATH : BUILD_PATH;
  const ogLocale =
    locale === "en" ? "en_US"
    : locale === "ar" || locale === "dz" ? "ar_DZ"
    : locale === "es" ? "es_ES"
    : locale === "pt" ? "pt_PT"
    : "fr_FR";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: {
      canonical,
      languages: {
        fr: BUILD_PATH,
        es: BUILD_ES_PATH,
        pt: BUILD_PT_PATH,
        "x-default": BUILD_PATH,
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

export default async function BuildPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getBuildCopy(locale);
  const summary = summarizeBuild();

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

      <FunnelTracker event="build_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="build_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="build_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="build_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="build_org_click"
            className="plan-cta secondary"
            href="/organisation-totale"
          >
            {copy.ctaOrg}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="build-summary">
          <h2 id="build-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.steps} {copy.stepsLabel} · {summary.readinessPct} %{" "}
            {copy.readinessLabel} · {summary.byStatus.proven}{" "}
            {copy.provenLabel} · {summary.byStatus.prepared}{" "}
            {copy.preparedLabel} · {summary.byStatus.blocked}{" "}
            {copy.blockedLabel} · {summary.itemsDocumented}/{summary.itemsTotal}{" "}
            {copy.itemsLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="build-steps">
          <h2 id="build-steps">{copy.stepsTitle}</h2>
          {BUILD_STEPS.map((entry) => (
            <section
              key={entry.id}
              className="mn-panel"
              aria-labelledby={`build-step-${entry.id}`}
            >
              <h3 id={`build-step-${entry.id}`}>
                {copy.stepNames[entry.id]} — {copy.statuses[entry.status]} ·{" "}
                {entry.documented}/{entry.items}
              </h3>
              {entry.path ? (
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="build_step_click"
                    className="plan-cta secondary"
                    href={entry.path}
                  >
                    {copy.stepNames[entry.id]}
                  </FunnelLink>
                </div>
              ) : null}
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="build-method">
          <h2 id="build-method">{copy.methodTitle}</h2>
          <p>{copy.methodBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="build-gates">
          <h2 id="build-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="build-honest">
          <h2 id="build-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/systemes-mise-en-oeuvre">
          Systèmes de mise en œuvre
        </Link>
        {" · "}
        <Link className="foot-link" href="/plateforme-one-universe">
          Plateforme ONE UNIVERSE
        </Link>
        {" · "}
        <Link className="foot-link" href="/aura-capital">
          AURA CAPITAL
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
