import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  INFRA_ES_PATH,
  INFRA_PATH,
  INFRA_PT_PATH,
  INFRA_SYSTEMS,
  getInfraCopy,
  summarizeInfra,
} from "../../lib/revenue-infrastructure.js";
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
  const copy = getInfraCopy(locale);
  const canonical =
    locale === "es" ? INFRA_ES_PATH : locale === "pt" ? INFRA_PT_PATH : INFRA_PATH;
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
        fr: INFRA_PATH,
        es: INFRA_ES_PATH,
        pt: INFRA_PT_PATH,
        "x-default": INFRA_PATH,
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

export default async function InfrastructureRevenusPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getInfraCopy(locale);
  const summary = summarizeInfra();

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

      <FunnelTracker event="infra_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="infra_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="infra_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="infra_flux_click"
            className="plan-cta secondary"
            href="/flux-financier"
          >
            {copy.ctaFlux}
          </FunnelLink>
          <FunnelLink
            event="infra_fonds_click"
            className="plan-cta secondary"
            href="/generer-fonds"
          >
            {copy.ctaFonds}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="infra-summary">
          <h2 id="infra-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.declaredSystems} {copy.declaredLabel} · {summary.mappedSystems}{" "}
            {copy.mappedLabel} · {summary.unmappedDeclared} {copy.unmappedLabel} ·{" "}
            {summary.byStatus.proven} {copy.provenLabel} · {summary.byStatus.prepared}{" "}
            {copy.preparedLabel} · {summary.byStatus.absent} {copy.absentLabel} ·{" "}
            {summary.provenAutomations} {copy.automationsLabel} · 0,00 €{" "}
            {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="infra-table">
          <h2 id="infra-table">{copy.tableTitle}</h2>
          {INFRA_SYSTEMS.map((entry) => (
            <section
              key={entry.id}
              className="mn-panel"
              aria-labelledby={`infra-${entry.id}`}
            >
              <h3 id={`infra-${entry.id}`}>
                {copy.names[entry.id]} — {copy.statuses[entry.status]}
              </h3>
              <p>{copy.categories[entry.category]}</p>
              <p>
                <strong>{copy.evidenceLabel} :</strong> {copy.evidence[entry.evidence]}
              </p>
              <p>
                <strong>{copy.gateLabel} :</strong> {copy.gates[entry.gate]}
              </p>
              {entry.href ? (
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="infra_system_click"
                    className="plan-cta secondary"
                    href={entry.href}
                  >
                    {copy.names[entry.id]}
                  </FunnelLink>
                </div>
              ) : null}
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="infra-rule">
          <h2 id="infra-rule">{copy.ruleTitle}</h2>
          <p>{copy.ruleBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="infra-honest">
          <h2 id="infra-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/revenus-international">
          Revenus internationaux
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
        <Link className="foot-link" href="/nexus-control-tower">
          NEXUS CONTROL TOWER
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
