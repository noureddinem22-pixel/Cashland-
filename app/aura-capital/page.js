import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  AURA_CAPITAL_ES_PATH,
  AURA_CAPITAL_PATH,
  AURA_CAPITAL_PT_PATH,
  AURA_MODULES,
  getAuraCopy,
  summarizeAuraCapital,
} from "../../lib/aura-capital.js";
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
  const copy = getAuraCopy(locale);
  const canonical =
    locale === "es"
      ? AURA_CAPITAL_ES_PATH
      : locale === "pt"
        ? AURA_CAPITAL_PT_PATH
        : AURA_CAPITAL_PATH;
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
        fr: AURA_CAPITAL_PATH,
        es: AURA_CAPITAL_ES_PATH,
        pt: AURA_CAPITAL_PT_PATH,
        "x-default": AURA_CAPITAL_PATH,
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

export default async function AuraCapitalPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getAuraCopy(locale);
  const summary = summarizeAuraCapital();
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

      <FunnelTracker event="aura_capital_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="aura_capital_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="aura_capital_flux_click"
            className="plan-cta secondary"
            href="/flux-financier"
          >
            {copy.ctaFlux}
          </FunnelLink>
          <FunnelLink
            event="aura_capital_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="aura_capital_fonds_click"
            className="plan-cta secondary"
            href="/generer-fonds"
          >
            {copy.ctaFonds}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="aura-summary">
          <h2 id="aura-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.modules} {copy.modulesLabel} · {summary.byStatus.proven}{" "}
            {copy.provenLabel} · {summary.byStatus.prepared} {copy.preparedLabel} · 0,00 €{" "}
            {copy.fundsLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section className="mn-panel" aria-labelledby="aura-example">
          <h2 id="aura-example">{copy.exampleTitle}</h2>
          <p>{copy.exampleBody}</p>
          <p>
            {example.healthScore}/100 · {example.reserveMonths} · {example.leveragePct} %
          </p>
        </section>

        <section aria-labelledby="aura-modules">
          <h2 id="aura-modules">{copy.modulesTitle}</h2>
          {AURA_MODULES.map((item) => (
            <section key={item.id} className="mn-panel" aria-labelledby={`aura-${item.id}`}>
              <h3 id={`aura-${item.id}`}>
                {copy.moduleNames[item.id]} — {copy.statuses[item.status]}
              </h3>
              {item.path ? (
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="aura_capital_module_click"
                    className="plan-cta secondary"
                    href={item.path}
                  >
                    {copy.moduleNames[item.id]}
                  </FunnelLink>
                </div>
              ) : null}
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="aura-plans">
          <h2 id="aura-plans">{copy.plansTitle}</h2>
          <p>{copy.plansBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="aura-honest">
          <h2 id="aura-honest">{copy.honestTitle}</h2>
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
