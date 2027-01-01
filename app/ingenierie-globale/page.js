import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  GME_BRANCHES,
  GME_ES_PATH,
  GME_PATH,
  GME_PHASES,
  GME_PT_PATH,
  GME_SYSTEMS,
  getGmeCopy,
  summarizeGlobalMaster,
} from "../../lib/global-master-engineering.js";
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
  const copy = getGmeCopy(locale);
  const canonical =
    locale === "es" ? GME_ES_PATH : locale === "pt" ? GME_PT_PATH : GME_PATH;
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
        fr: GME_PATH,
        es: GME_ES_PATH,
        pt: GME_PT_PATH,
        "x-default": GME_PATH,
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

export default async function GlobalMasterPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getGmeCopy(locale);
  const summary = summarizeGlobalMaster();
  const example = summary.example;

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

      <FunnelTracker event="gme_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="gme_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="gme_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="gme_engine_click"
            className="plan-cta secondary"
            href="/moteur-revenus-global"
          >
            {copy.ctaEngine}
          </FunnelLink>
          <FunnelLink
            event="gme_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="gme-summary">
          <h2 id="gme-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.systems} {copy.systemsLabel} · {summary.byStatus.proven}{" "}
            {copy.provenLabel} · {summary.byStatus.prepared} {copy.preparedLabel} ·{" "}
            {summary.byStatus.blocked} {copy.blockedLabel} · {summary.byStatus.absent}{" "}
            {copy.absentLabel} · {summary.readinessPct} % {copy.readinessLabel} · 0,00 €{" "}
            {copy.revenueLabel}
          </p>
        </section>

        <section className="mn-panel" aria-labelledby="gme-example">
          <h2 id="gme-example">{copy.exampleTitle}</h2>
          <p>{copy.exampleBody}</p>
          <p>
            {example.stage} · {example.actions.map((action) => action.id).join(" · ")}
          </p>
        </section>

        <section aria-labelledby="gme-systems">
          <h2 id="gme-systems">{copy.systemsTitle}</h2>
          {GME_SYSTEMS.map((item) => (
            <section key={item.id} className="mn-panel" aria-labelledby={`gme-${item.id}`}>
              <h3 id={`gme-${item.id}`}>
                {copy.systemNames[item.id]} — {copy.statuses[item.status]}
              </h3>
              <p>{copy.branchNames[item.branch] || item.branch}</p>
              <div className="marketing-cta-row">
                <FunnelLink
                  event="gme_system_click"
                  className="plan-cta secondary"
                  href={item.path}
                >
                  {copy.systemNames[item.id]}
                </FunnelLink>
              </div>
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="gme-branches">
          <h2 id="gme-branches">{copy.branchesTitle}</h2>
          <p>{GME_BRANCHES.map((branch) => copy.branchNames[branch]).join(" · ")}</p>
        </section>

        <section className="mn-panel" aria-labelledby="gme-phases">
          <h2 id="gme-phases">{copy.phasesTitle}</h2>
          <p>
            {GME_PHASES.map(
              (phase) => `${copy.phaseNames[phase.id]} — ${copy.statuses[phase.status]}`,
            ).join(" · ")}
          </p>
        </section>

        <section className="mn-panel" aria-labelledby="gme-honest">
          <h2 id="gme-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/plateforme-one-universe">
          Plateforme ONE UNIVERSE
        </Link>
        {" · "}
        <Link className="foot-link" href="/systemes-mise-en-oeuvre">
          Systèmes de mise en œuvre
        </Link>
        {" · "}
        <Link className="foot-link" href="/moteur-revenus-global">
          Moteur de revenus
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
