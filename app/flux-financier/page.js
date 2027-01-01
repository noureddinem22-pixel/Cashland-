import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  FLUX_CHANNELS,
  FLUX_ES_PATH,
  FLUX_PATH,
  FLUX_PT_PATH,
  getFluxCopy,
  summarizeFlux,
} from "../../lib/flux-financier.js";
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
  const copy = getFluxCopy(locale);
  const canonical =
    locale === "es" ? FLUX_ES_PATH : locale === "pt" ? FLUX_PT_PATH : FLUX_PATH;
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
        fr: FLUX_PATH,
        es: FLUX_ES_PATH,
        pt: FLUX_PT_PATH,
        "x-default": FLUX_PATH,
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

export default async function FluxFinancierPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getFluxCopy(locale);
  const summary = summarizeFlux();
  const ordered = [...FLUX_CHANNELS].sort((a, b) => a.priority - b.priority);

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

      <FunnelTracker event="flux_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="flux_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="flux_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="flux_simulator_click"
            className="plan-cta secondary"
            href="/dahka-fin-log"
          >
            {copy.ctaSimulator}
          </FunnelLink>
          <FunnelLink
            event="flux_fonds_click"
            className="plan-cta secondary"
            href="/generer-fonds"
          >
            {copy.ctaFonds}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="flux-summary">
          <h2 id="flux-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.totalChannels} {copy.channelsLabel} · {summary.byReadiness.ready}{" "}
            {copy.readyLabel} · {summary.byReadiness.prepared} {copy.preparedLabel} ·{" "}
            {summary.byReadiness.external} {copy.externalLabel} · 0,00 €{" "}
            {copy.provenLabel}
          </p>
        </section>

        <section aria-labelledby="flux-table">
          <h2 id="flux-table">{copy.tableTitle}</h2>
          {ordered.map((channel) => {
            const text = copy.channels[channel.id];
            return (
              <section
                key={channel.id}
                className="mn-panel"
                aria-labelledby={`flux-${channel.id}`}
              >
                <h3 id={`flux-${channel.id}`}>
                  {channel.priority}. {text.name} — {copy.readiness[channel.readiness]}
                </h3>
                <p>
                  <strong>{copy.ownerLabel} :</strong> {copy.owner[channel.owner]}
                </p>
                <p>
                  <strong>{copy.triggerLabel} :</strong> {text.trigger}
                </p>
                <p>
                  <strong>{copy.nextLabel} :</strong> {text.next}
                </p>
                <p>
                  <strong>{copy.proofLabel} :</strong> {text.proof}
                </p>
                <div className="marketing-cta-row">
                  <Link className="plan-cta secondary" href={channel.href}>
                    {text.name}
                  </Link>
                </div>
              </section>
            );
          })}
        </section>

        <section className="mn-panel" aria-labelledby="flux-simulator">
          <h2 id="flux-simulator">{copy.simulatorTitle}</h2>
          <p>{copy.simulatorBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="flux-honest">
          <h2 id="flux-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/generer-fonds">
          Générer des fonds
        </Link>
        {" · "}
        <Link className="foot-link" href="/systeme-revenus">
          Système revenus
        </Link>
        {" · "}
        <Link className="foot-link" href="/revenus-international">
          Revenus internationaux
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
