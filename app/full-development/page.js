import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  FULLDEV_ES_PATH,
  FULLDEV_PATH,
  FULLDEV_PROJECTS,
  FULLDEV_PT_PATH,
  FULLDEV_RULES,
  getFullDevCopy,
  summarizeFullDev,
} from "../../lib/full-development.js";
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
  const copy = getFullDevCopy(locale);
  const canonical =
    locale === "es" ? FULLDEV_ES_PATH : locale === "pt" ? FULLDEV_PT_PATH : FULLDEV_PATH;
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
        fr: FULLDEV_PATH,
        es: FULLDEV_ES_PATH,
        pt: FULLDEV_PT_PATH,
        "x-default": FULLDEV_PATH,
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

export default async function FullDevPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getFullDevCopy(locale);
  const summary = summarizeFullDev();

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

      <FunnelTracker event="fulldev_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="fulldev_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="fulldev_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="fulldev_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="fulldev_schema_click"
            className="plan-cta secondary"
            href="/schema-architecture"
          >
            {copy.ctaSchema}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="fulldev-summary">
          <h2 id="fulldev-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.rules} {copy.rulesLabel} · {summary.projects} {copy.projectsLabel} · {summary.readinessPct} % {copy.readinessLabel} · {summary.byStatus.confirmed} {copy.confirmedLabel} · {summary.byStatus.prepared} {copy.preparedLabel} · {summary.byStatus.toVerify} {copy.toVerifyLabel} · {summary.byStatus.blocked} {copy.blockedLabel} · {summary.checklistProven}/{summary.checklistTotal} {copy.checklistLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="fulldev-rules">
          <h2 id="fulldev-rules">{copy.rulesTitle}</h2>
          <ul>
            {FULLDEV_RULES.map((entry) => (
              <li key={entry.id}>
                <FunnelLink event="fulldev_rule_click" href={entry.path}>
                  {copy.ruleNames[entry.id]}
                </FunnelLink>{" "}
                — {copy.statuses[entry.status]}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="fulldev-projects">
          <h2 id="fulldev-projects">{copy.projectsTitle}</h2>
          <p>{copy.projectsBody}</p>
          <ul>
            {FULLDEV_PROJECTS.map((entry) => (
              <li key={entry.id}>
                {entry.path ? (
                  <FunnelLink event="fulldev_project_click" href={entry.path}>
                    {entry.name}
                  </FunnelLink>
                ) : (
                  entry.name
                )}{" "}
                — {copy.statuses[entry.status]} · {entry.checklist}/14 · 0,00 €
              </li>
            ))}
          </ul>
        </section>

        <section className="mn-panel" aria-labelledby="fulldev-gates">
          <h2 id="fulldev-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="fulldev-honest">
          <h2 id="fulldev-honest">{copy.honestTitle}</h2>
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
          Audit et finalisation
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
