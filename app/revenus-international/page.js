import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  INTL_CIRCLES,
  INTL_ES_PATH,
  INTL_PATH,
  INTL_PT_PATH,
  getIntlCopy,
  summarizeIntl,
} from "../../lib/revenus-international.js";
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
  const copy = getIntlCopy(locale);
  const canonical =
    locale === "es" ? INTL_ES_PATH : locale === "pt" ? INTL_PT_PATH : INTL_PATH;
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
        fr: INTL_PATH,
        es: INTL_ES_PATH,
        pt: INTL_PT_PATH,
        "x-default": INTL_PATH,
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

export default async function RevenusInternationalPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getIntlCopy(locale);
  const summary = summarizeIntl();
  const ordered = [...INTL_CIRCLES].sort((a, b) => a.priority - b.priority);

  return (
    <main id="contenu" tabIndex={-1}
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

      <FunnelTracker event="intl_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="intl_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="intl_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="intl_flux_click"
            className="plan-cta secondary"
            href="/flux-financier"
          >
            {copy.ctaFlux}
          </FunnelLink>
          <FunnelLink
            event="intl_fonds_click"
            className="plan-cta secondary"
            href="/generer-fonds"
          >
            {copy.ctaFonds}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="intl-summary">
          <h2 id="intl-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.totalCircles} {copy.circlesLabel} · {summary.byStatus.active}{" "}
            {copy.activeLabel} · {summary.byStatus.prepared} {copy.preparedLabel} ·{" "}
            {summary.totalAssets} {copy.assetsLabel} · {summary.totalGates}{" "}
            {copy.gatesLabel} · 0,00 € {copy.provenLabel}
          </p>
        </section>

        <section aria-labelledby="intl-table">
          <h2 id="intl-table">{copy.tableTitle}</h2>
          {ordered.map((circle) => {
            const text = copy.circles[circle.id];
            return (
              <section
                key={circle.id}
                className="mn-panel"
                aria-labelledby={`intl-${circle.id}`}
              >
                <h3 id={`intl-${circle.id}`}>
                  {text.name} — {copy.status[circle.status]}
                </h3>
                <p>
                  <strong>{copy.assetsLabel2} :</strong> {text.assets} (
                  {circle.assets.length})
                </p>
                <p>
                  <strong>{copy.gatesLabel2} :</strong> {text.gates} (
                  {circle.gates.length})
                </p>
                <p>
                  <strong>{copy.nextLabel} :</strong> {text.next}
                </p>
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="intl_circle_click"
                    className="plan-cta secondary"
                    href={circle.href}
                  >
                    {text.name}
                  </FunnelLink>
                </div>
              </section>
            );
          })}
        </section>

        <section className="mn-panel" aria-labelledby="intl-rule">
          <h2 id="intl-rule">{copy.ruleTitle}</h2>
          <p>{copy.ruleBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="intl-honest">
          <h2 id="intl-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/global-money-making">
          Global Money-Making
        </Link>
        {" · "}
        <Link className="foot-link" href="/generer-fonds">
          Générer des fonds
        </Link>
        {" · "}
        <Link className="foot-link" href="/systeme-revenus">
          Système revenus
        </Link>
        {" · "}
        <Link className="foot-link" href="/flux-financier">
          Flux financier
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-fin-log">
          DAHKA FIN-LOG
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
