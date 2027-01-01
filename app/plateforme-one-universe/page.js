import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { CONTROL_TOWER_SNAPSHOT } from "../../lib/control-tower/snapshot.js";
import {
  PLATFORM_ES_PATH,
  PLATFORM_PATH,
  PLATFORM_PT_PATH,
  getPlatformCopy,
  summarizePlatform,
} from "../../lib/platform-one-universe.js";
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
  const copy = getPlatformCopy(locale);
  const canonical =
    locale === "es" ? PLATFORM_ES_PATH : locale === "pt" ? PLATFORM_PT_PATH : PLATFORM_PATH;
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
        fr: PLATFORM_PATH,
        es: PLATFORM_ES_PATH,
        pt: PLATFORM_PT_PATH,
        "x-default": PLATFORM_PATH,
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

export default async function PlateformeOneUniversePage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getPlatformCopy(locale);
  const summary = summarizePlatform();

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

      <FunnelTracker event="platform_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="platform_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="platform_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="platform_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="platform_infra_click"
            className="plan-cta secondary"
            href="/infrastructure-revenus"
          >
            {copy.ctaInfra}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="platform-summary">
          <h2 id="platform-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.applications} {copy.appsLabel} · {summary.linkedApplications}{" "}
            {copy.linkedLabel} · {summary.provenCriteria}/{summary.totalCriteria}{" "}
            {copy.criteriaLabel} · {summary.mappedSystems} {copy.systemsLabel}{" "}
            {summary.declaredSystems} {copy.declaredLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section className="mn-panel" aria-labelledby="platform-engine">
          <h2 id="platform-engine">{copy.engineTitle}</h2>
          <p>{copy.engineBody}</p>
        </section>

        <section aria-labelledby="platform-apps">
          <h2 id="platform-apps">{copy.appsTitle}</h2>
          {CONTROL_TOWER_SNAPSHOT.apps.map((app) => (
            <section key={app.id} className="mn-panel" aria-labelledby={`platform-${app.id}`}>
              <h3 id={`platform-${app.id}`}>
                {app.name} — {copy.statuses[app.status]}
              </h3>
              <p>
                {app.proven}/14 {copy.criteriaWord}
              </p>
              {app.path ? (
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="platform_app_click"
                    className="plan-cta secondary"
                    href={app.path}
                  >
                    {app.name}
                  </FunnelLink>
                </div>
              ) : (
                <p>{copy.blockedNote}</p>
              )}
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="platform-rule">
          <h2 id="platform-rule">{copy.ruleTitle}</h2>
          <p>{copy.ruleBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="platform-honest">
          <h2 id="platform-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/nexus-control-tower">
          NEXUS CONTROL TOWER
        </Link>
        {" · "}
        <Link className="foot-link" href="/infrastructure-revenus">
          Infrastructure revenus
        </Link>
        {" · "}
        <Link className="foot-link" href="/flux-financier">
          Flux financier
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
