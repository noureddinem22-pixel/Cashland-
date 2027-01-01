import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  AUDIT_PHASES,
  AUDIT_ES_PATH,
  AUDIT_PATH,
  AUDIT_PT_PATH,
  getAuditCopy,
  summarizeAudit,
} from "../../lib/audit-finalisation.js";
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
  const copy = getAuditCopy(locale);
  const canonical =
    locale === "es" ? AUDIT_ES_PATH : locale === "pt" ? AUDIT_PT_PATH : AUDIT_PATH;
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
        fr: AUDIT_PATH,
        es: AUDIT_ES_PATH,
        pt: AUDIT_PT_PATH,
        "x-default": AUDIT_PATH,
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

export default async function AuditPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getAuditCopy(locale);
  const summary = summarizeAudit();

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

      <FunnelTracker event="audit_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="audit_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="audit_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="audit_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="audit_dev_click"
            className="plan-cta secondary"
            href="/developpement-integral"
          >
            {copy.ctaDev}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="audit-summary">
          <h2 id="audit-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.phases} {copy.phasesLabel} · {summary.readinessPct} %{" "}
            {copy.readinessLabel} · {summary.byStatus.confirmed}{" "}
            {copy.confirmedLabel} · {summary.byStatus.prepared}{" "}
            {copy.preparedLabel} · {summary.byStatus.blocked}{" "}
            {copy.blockedLabel} · {summary.itemsDocumented}/{summary.itemsTotal}{" "}
            {copy.itemsLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="audit-phases">
          <h2 id="audit-phases">{copy.phasesTitle}</h2>
          {AUDIT_PHASES.map((entry) => (
            <section
              key={entry.id}
              className="mn-panel"
              aria-labelledby={`audit-phase-${entry.id}`}
            >
              <h3 id={`audit-phase-${entry.id}`}>
                {copy.phaseNames[entry.id]} — {copy.statuses[entry.status]} ·{" "}
                {entry.documented}/{entry.items}
              </h3>
              {entry.path ? (
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="audit_phase_click"
                    className="plan-cta secondary"
                    href={entry.path}
                  >
                    {copy.phaseNames[entry.id]}
                  </FunnelLink>
                </div>
              ) : null}
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="audit-method">
          <h2 id="audit-method">{copy.methodTitle}</h2>
          <p>{copy.methodBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="audit-gates">
          <h2 id="audit-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="audit-honest">
          <h2 id="audit-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/developpement-integral">
          Développement intégral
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
