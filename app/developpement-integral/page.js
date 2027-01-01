import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  DEV_PROJECTS,
  DEV_SECTIONS,
  DEV_ES_PATH,
  DEV_PATH,
  
  
  DEV_PT_PATH,
  getDevCopy,
  summarizeDev,
} from "../../lib/developpement-integral.js";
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
  const copy = getDevCopy(locale);
  const canonical =
    locale === "es" ? DEV_ES_PATH : locale === "pt" ? DEV_PT_PATH : DEV_PATH;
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
        fr: DEV_PATH,
        es: DEV_ES_PATH,
        pt: DEV_PT_PATH,
        "x-default": DEV_PATH,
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

export default async function DevPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getDevCopy(locale);
  const summary = summarizeDev();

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

      <FunnelTracker event="dev_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="dev_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="dev_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="dev_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="dev_finish_click"
            className="plan-cta secondary"
            href="/finition-experte"
          >
            {copy.ctaFinish}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="dev-summary">
          <h2 id="dev-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.sections} {copy.sectionsLabel} · {summary.readinessPct} %{" "}
            {copy.readinessLabel} · {summary.byStatus.confirmed}{" "}
            {copy.confirmedLabel} · {summary.byStatus.prepared}{" "}
            {copy.preparedLabel} · {summary.byStatus.blocked}{" "}
            {copy.blockedLabel} · {summary.itemsDocumented}/{summary.itemsTotal}{" "}
            {copy.itemsLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="dev-sections">
          <h2 id="dev-sections">{copy.sectionsTitle}</h2>
          {DEV_SECTIONS.map((entry) => (
            <section
              key={entry.id}
              className="mn-panel"
              aria-labelledby={`dev-section-${entry.id}`}
            >
              <h3 id={`dev-section-${entry.id}`}>
                {copy.sectionNames[entry.id]} — {copy.statuses[entry.status]} ·{" "}
                {entry.documented}/{entry.items}
              </h3>
              {entry.path ? (
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="dev_section_click"
                    className="plan-cta secondary"
                    href={entry.path}
                  >
                    {copy.sectionNames[entry.id]}
                  </FunnelLink>
                </div>
              ) : null}
            </section>
          ))}
        </section>

        <section aria-labelledby="dev-projects">
          <h2 id="dev-projects">{copy.projectsTitle}</h2>
          <p>{copy.projectsBody}</p>
          {DEV_PROJECTS.map((entry) => (
            <section key={entry.id} className="mn-panel" aria-labelledby={`dev-project-${entry.id}`}>
              <h3 id={`dev-project-${entry.id}`}>
                {entry.name} — {copy.statuses[entry.status]} · {entry.checklist}/14 {copy.checklistLabel} · 0,00 € {copy.revenueLabel}
              </h3>
              {entry.path ? (
                <div className="marketing-cta-row">
                  <FunnelLink event="dev_project_click" className="plan-cta secondary" href={entry.path}>
                    {entry.name}
                  </FunnelLink>
                </div>
              ) : null}
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="dev-method">
          <h2 id="dev-method">{copy.methodTitle}</h2>
          <p>{copy.methodBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="dev-gates">
          <h2 id="dev-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="dev-honest">
          <h2 id="dev-honest">{copy.honestTitle}</h2>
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
