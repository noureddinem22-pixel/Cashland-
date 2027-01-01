import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  GMM_ES_PATH,
  GMM_PATH,
  GMM_PRODUCTS,
  GMM_PT_PATH,
  getGmmCopy,
  summarizeGmm,
} from "../../lib/global-money-making.js";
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
  const copy = getGmmCopy(locale);
  const canonical =
    locale === "es" ? GMM_ES_PATH : locale === "pt" ? GMM_PT_PATH : GMM_PATH;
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
        fr: GMM_PATH,
        es: GMM_ES_PATH,
        pt: GMM_PT_PATH,
        "x-default": GMM_PATH,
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

export default async function GlobalMoneyMakingPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getGmmCopy(locale);
  const summary = summarizeGmm();
  const ordered = [...GMM_PRODUCTS].sort((a, b) => a.priority - b.priority);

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

      <FunnelTracker event="gmm_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="gmm_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="gmm_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="gmm_flux_click"
            className="plan-cta secondary"
            href="/flux-financier"
          >
            {copy.ctaFlux}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="gmm-summary">
          <h2 id="gmm-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.totalProducts} {copy.productsLabel} · {summary.byStatus.live}{" "}
            {copy.liveLabel} · {summary.byStatus.prepared} {copy.preparedLabel} ·{" "}
            {summary.byStatus.gated} {copy.gatedLabel} · {summary.totalAssets}{" "}
            {copy.assetsLabel} · {summary.totalGates} {copy.gatesLabel} ·{" "}
            {summary.readinessPercent} % {copy.readinessLabel} · 0,00 €{" "}
            {copy.provenLabel}
          </p>
        </section>

        <section aria-labelledby="gmm-table">
          <h2 id="gmm-table">{copy.tableTitle}</h2>
          {ordered.map((product) => {
            const text = copy.products[product.id];
            return (
              <section
                key={product.id}
                className="mn-panel"
                aria-labelledby={`gmm-${product.id}`}
              >
                <h3 id={`gmm-${product.id}`}>
                  {text.name} — {copy.status[product.status]}
                </h3>
                <p>
                  <strong>{copy.proofLabel} :</strong> {text.proof} (
                  {product.assets.length})
                </p>
                <p>
                  <strong>{copy.gateLabel} :</strong> {text.gate} (
                  {product.gates.length})
                </p>
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="gmm_product_click"
                    className="plan-cta secondary"
                    href={product.href}
                  >
                    {text.name}
                  </FunnelLink>
                </div>
              </section>
            );
          })}
        </section>

        <section className="mn-panel" aria-labelledby="gmm-rule">
          <h2 id="gmm-rule">{copy.ruleTitle}</h2>
          <p>{copy.ruleBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="gmm-honest">
          <h2 id="gmm-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/generer-fonds">
          Générer des fonds
        </Link>
        {" · "}
        <Link className="foot-link" href="/flux-financier">
          Flux financier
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
