import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  ENGINE_AI_CAPABILITIES,
  ENGINE_PRODUCTS,
  REVENUE_ENGINE_ES_PATH,
  REVENUE_ENGINE_PATH,
  REVENUE_ENGINE_PT_PATH,
  getEngineCopy,
  summarizeRevenueEngine,
} from "../../lib/global-revenue-engine.js";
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
  const copy = getEngineCopy(locale);
  const canonical =
    locale === "es"
      ? REVENUE_ENGINE_ES_PATH
      : locale === "pt"
        ? REVENUE_ENGINE_PT_PATH
        : REVENUE_ENGINE_PATH;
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
        fr: REVENUE_ENGINE_PATH,
        es: REVENUE_ENGINE_ES_PATH,
        pt: REVENUE_ENGINE_PT_PATH,
        "x-default": REVENUE_ENGINE_PATH,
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

export default async function RevenueEnginePage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getEngineCopy(locale);
  const summary = summarizeRevenueEngine();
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

      <FunnelTracker event="engine_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="engine_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="engine_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="engine_flux_click"
            className="plan-cta secondary"
            href="/flux-financier"
          >
            {copy.ctaFlux}
          </FunnelLink>
          <FunnelLink
            event="engine_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="engine-summary">
          <h2 id="engine-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.products} {copy.productsLabel} · {summary.productsByStatus.proven}{" "}
            {copy.provenLabel} · {summary.productsByStatus.prepared} {copy.preparedLabel} ·{" "}
            {summary.aiCapabilities} {copy.aiLabel} · {summary.monetizationModes}{" "}
            {copy.modesLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section className="mn-panel" aria-labelledby="engine-example">
          <h2 id="engine-example">{copy.exampleTitle}</h2>
          <p>{copy.exampleBody}</p>
          <p>
            {example.collectionRatePct} % · {example.recurringSharePct} % ·{" "}
            {example.netProfitCents / 100} €
          </p>
        </section>

        <section aria-labelledby="engine-products">
          <h2 id="engine-products">{copy.productsTitle}</h2>
          {ENGINE_PRODUCTS.map((item) => (
            <section key={item.id} className="mn-panel" aria-labelledby={`engine-${item.id}`}>
              <h3 id={`engine-${item.id}`}>
                {copy.productNames[item.id]} — {copy.statuses[item.status]}
              </h3>
              <div className="marketing-cta-row">
                <FunnelLink
                  event="engine_product_click"
                  className="plan-cta secondary"
                  href={item.path}
                >
                  {copy.productNames[item.id]}
                </FunnelLink>
              </div>
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="engine-ai">
          <h2 id="engine-ai">{copy.aiTitle}</h2>
          <p>{copy.aiBody}</p>
          {ENGINE_AI_CAPABILITIES.map((item) => (
            <p key={item.id}>
              {copy.aiNames[item.id]} — {copy.statuses[item.status]}
            </p>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="engine-monetization">
          <h2 id="engine-monetization">{copy.monetizationTitle}</h2>
          <p>{copy.monetizationBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="engine-honest">
          <h2 id="engine-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/aura-capital">
          AURA CAPITAL
        </Link>
        {" · "}
        <Link className="foot-link" href="/plateforme-one-universe">
          Plateforme ONE UNIVERSE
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
