import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  ENGINEERING_DOMAINS,
  ENGINEERING_ES_PATH,
  ENGINEERING_PATH,
  ENGINEERING_PT_PATH,
  getEngineeringCopy,
  summarizeEngineering,
} from "../../lib/ingenierie-totale.js";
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
  const copy = getEngineeringCopy(locale);
  const canonical =
    locale === "es" ? ENGINEERING_ES_PATH : locale === "pt" ? ENGINEERING_PT_PATH : ENGINEERING_PATH;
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
        fr: ENGINEERING_PATH,
        es: ENGINEERING_ES_PATH,
        pt: ENGINEERING_PT_PATH,
        "x-default": ENGINEERING_PATH,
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

export default async function EngineeringPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getEngineeringCopy(locale);
  const summary = summarizeEngineering();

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

      <FunnelTracker event="engineering_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="engineering_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="engineering_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="engineering_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="engineering_schema_click"
            className="plan-cta secondary"
            href="/schema-architecture"
          >
            {copy.ctaSchema}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="engineering-summary">
          <h2 id="engineering-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.domains} {copy.domainsLabel} · {summary.readinessPct} % {copy.readinessLabel} · {summary.byStatus.confirmed} {copy.confirmedLabel} · {summary.byStatus.prepared} {copy.preparedLabel} · {summary.byStatus.blocked} {copy.blockedLabel} · {summary.documentedElements}/{summary.totalElements} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="engineering-domains">
          <h2 id="engineering-domains">{copy.domainsTitle}</h2>
          <p>DAHKA ONE UNIVERSE · NEXUS CONTROL TOWER · 15 applications · 110/210</p>
          {ENGINEERING_DOMAINS.map((entry) => (
            <section
              key={entry.id}
              className="mn-panel"
              aria-labelledby={`engineering-domain-${entry.id}`}
            >
              <h3 id={`engineering-domain-${entry.id}`}>
                {copy.domainNames[entry.id]} — {copy.statuses[entry.status]}
              </h3>
              <p>
                {entry.documented}/{entry.total} · {copy.statuses[entry.status]}
              </p>
              <div className="marketing-cta-row">
                <FunnelLink
                  event="engineering_domain_click"
                  className="plan-cta secondary"
                  href={entry.path}
                >
                  {copy.domainNames[entry.id]}
                </FunnelLink>
              </div>
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="engineering-method">
          <h2 id="engineering-method">{copy.methodTitle}</h2>
          <p>{copy.methodBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="engineering-gates">
          <h2 id="engineering-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="engineering-honest">
          <h2 id="engineering-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/schema-architecture">
          Schéma d'architecture
        </Link>
        {" · "}
        <Link className="foot-link" href="/finition-experte">
          Finition experte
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
