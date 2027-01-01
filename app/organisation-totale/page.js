import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { localizedPath } from "../../lib/i18n/translated-routes.js";
import {
  ORG_DIRECTIONS,
  ORG_ES_PATH,
  ORG_PATH,
  ORG_PLATFORMS,
  ORG_PLATFORM_NAMES,
  ORG_PT_PATH,
  getOrgCopy,
  summarizeOrganization,
} from "../../lib/organisation-totale.js";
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
  const copy = getOrgCopy(locale);
  const canonical =
    locale === "es" ? ORG_ES_PATH : locale === "pt" ? ORG_PT_PATH : ORG_PATH;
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
        fr: ORG_PATH,
        es: ORG_ES_PATH,
        pt: ORG_PT_PATH,
        "x-default": ORG_PATH,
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

export default async function OrganizationPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getOrgCopy(locale);
  const summary = summarizeOrganization();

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

      <FunnelTracker event="org_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="org_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="org_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="org_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="org_aura_click"
            className="plan-cta secondary"
            href="/aura-capital"
          >
            {copy.ctaAura}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="org-summary">
          <h2 id="org-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.mappedTotal} {copy.mappedLabel} · {summary.readinessPct} %{" "}
            {copy.readinessLabel} · {summary.mappedByStatus.proven}{" "}
            {copy.provenLabel} · {summary.mappedByStatus.prepared}{" "}
            {copy.preparedLabel} · {summary.mappedByStatus.blocked}{" "}
            {copy.blockedLabel} · {summary.mappedByStatus.absent}{" "}
            {copy.absentLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="org-directions">
          <h2 id="org-directions">{copy.directionsTitle}</h2>
          {ORG_DIRECTIONS.map((entry) => (
            <section
              key={entry.id}
              className="mn-panel"
              aria-labelledby={`org-dir-${entry.id}`}
            >
              <h3 id={`org-dir-${entry.id}`}>
                {copy.directionNames[entry.id]} — {copy.statuses[entry.status]}
              </h3>
              {entry.path ? (
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="org_direction_click"
                    className="plan-cta secondary"
                    href={localizedPath(entry.path, locale)}
                  >
                    {copy.directionNames[entry.id]}
                  </FunnelLink>
                </div>
              ) : null}
            </section>
          ))}
        </section>

        <section aria-labelledby="org-platforms">
          <h2 id="org-platforms">{copy.platformsTitle}</h2>
          {ORG_PLATFORMS.map((entry) => (
            <section
              key={entry.id}
              className="mn-panel"
              aria-labelledby={`org-plat-${entry.id}`}
            >
              <h3 id={`org-plat-${entry.id}`}>
                {ORG_PLATFORM_NAMES[entry.id]} — {copy.statuses[entry.status]}
              </h3>
              {entry.path ? (
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="org_platform_click"
                    className="plan-cta secondary"
                    href={localizedPath(entry.path, locale)}
                  >
                    {ORG_PLATFORM_NAMES[entry.id]}
                  </FunnelLink>
                </div>
              ) : null}
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="org-method">
          <h2 id="org-method">{copy.methodTitle}</h2>
          <p>{copy.methodBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="org-indicators">
          <h2 id="org-indicators">{copy.indicatorsTitle}</h2>
          <p>{copy.indicatorsBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="org-gates">
          <h2 id="org-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="org-honest">
          <h2 id="org-honest">{copy.honestTitle}</h2>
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
