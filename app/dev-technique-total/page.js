import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  DEVTECH_ES_PATH,
  DEVTECH_PATH,
  DEVTECH_CIRCLES,
  DEVTECH_PT_PATH,
  DEVTECH_PILLARS,
  getDevTechCopy,
  summarizeDevTech,
} from "../../lib/dev-technique-total.js";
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
  const copy = getDevTechCopy(locale);
  const canonical =
    locale === "es" ? DEVTECH_ES_PATH : locale === "pt" ? DEVTECH_PT_PATH : DEVTECH_PATH;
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
        fr: DEVTECH_PATH,
        es: DEVTECH_ES_PATH,
        pt: DEVTECH_PT_PATH,
        "x-default": DEVTECH_PATH,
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

export default async function DevTechPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getDevTechCopy(locale);
  const summary = summarizeDevTech();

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

      <FunnelTracker event="devtech_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="devtech_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="devtech_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="devtech_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="devtech_intl_click"
            className="plan-cta secondary"
            href="/schema-architecture"
          >
            {copy.ctaSchema}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="devtech-summary">
          <h2 id="devtech-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.pillars} {copy.pillarsLabel} · {summary.circles} {copy.circlesLabel} · {summary.readinessPct} % {copy.readinessLabel} · {summary.byStatus.confirmed} {copy.confirmedLabel} · {summary.byStatus.prepared} {copy.preparedLabel} · {summary.byStatus.blocked} {copy.blockedLabel} · {summary.liveAssets} {copy.assetsLabel} · {summary.proofGates} {copy.gatesLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="devtech-rules">
          <h2 id="devtech-rules">{copy.pillarsTitle}</h2>
          <ul>
            {DEVTECH_PILLARS.map((entry) => (
              <li key={entry.id}>
                <FunnelLink event="devtech_pillar_click" href={entry.path}>
                  {copy.pillarNames[entry.id]}
                </FunnelLink>{" "}
                — {copy.statuses[entry.status]}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="devtech-projects">
          <h2 id="devtech-projects">{copy.circlesTitle}</h2>
          <p>{copy.circlesBody}</p>
          <ul>
            {DEVTECH_CIRCLES.map((entry) => (
              <li key={entry.id}>
                <FunnelLink event="devtech_circle_click" href={entry.href}>
                  {entry.id}
                </FunnelLink>{" "}
                — {copy.circleStatuses[entry.status]} · {entry.assets.length} {copy.assetsLabel} · {entry.gates.length} {copy.gatesLabel}
              </li>
            ))}
          </ul>
        </section>

        <section className="mn-panel" aria-labelledby="devtech-gates">
          <h2 id="devtech-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="devtech-honest">
          <h2 id="devtech-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/full-development">
          Full development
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
