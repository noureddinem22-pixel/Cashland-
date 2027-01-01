import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  REVENUE_CHANNELS,
  REVENUE_STEPS,
  REVENUS_ES_PATH,
  REVENUS_PATH,
  REVENUS_PT_PATH,
  getRevenusCopy,
  summarizeRevenueDevelopment,
} from "../../lib/developper-revenus.js";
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
  const copy = getRevenusCopy(locale);
  const canonical =
    locale === "es" ? REVENUS_ES_PATH : locale === "pt" ? REVENUS_PT_PATH : REVENUS_PATH;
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
        fr: REVENUS_PATH,
        es: REVENUS_ES_PATH,
        pt: REVENUS_PT_PATH,
        "x-default": REVENUS_PATH,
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

export default async function RevenusPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getRevenusCopy(locale);
  const summary = summarizeRevenueDevelopment();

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

      <FunnelTracker event="revenus_dev_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="revenus_dev_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="revenus_dev_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="revenus_dev_flux_click"
            className="plan-cta secondary"
            href="/flux-financier"
          >
            {copy.ctaFlux}
          </FunnelLink>
          <FunnelLink
            event="revenus_dev_intl_click"
            className="plan-cta secondary"
            href="/revenus-international"
          >
            {copy.ctaIntl}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="revenus-summary">
          <h2 id="revenus-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.channels} {copy.channelsLabel} · {summary.circles}{" "}
            {copy.circlesLabel} · {summary.steps} {copy.stepsLabel} · {summary.prospects}{" "}
            {copy.prospectsLabel} · {summary.readinessPct} % {copy.readinessLabel} · 0,00
            € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="revenus-steps">
          <h2 id="revenus-steps">{copy.stepsTitle}</h2>
          <p>{copy.stepsBody}</p>
          <ol>
            {REVENUE_STEPS.map((step) => (
              <li key={step.id}>
                {copy.steps[step.id].name} — {copy.owners[step.owner]} ·{" "}
                {copy.steps[step.id].proof}
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="revenus-channels">
          <h2 id="revenus-channels">{copy.channelsTitle}</h2>
          <p>{copy.channelsBody}</p>
          <ul>
            {REVENUE_CHANNELS.map((channel) => (
              <li key={channel.id}>
                <FunnelLink event="revenus_dev_channel_click" href={channel.href}>
                  {channel.id}
                </FunnelLink>{" "}
                — {copy.readiness[channel.readiness]} · {copy.owners[channel.owner]}
              </li>
            ))}
          </ul>
        </section>

        <section className="mn-panel" aria-labelledby="revenus-circles">
          <h2 id="revenus-circles">{copy.circlesTitle}</h2>
          <p>{copy.circlesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="revenus-honest">
          <h2 id="revenus-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/affiliation">
          Affiliation
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-one-universe">
          DAHKA ONE UNIVERSE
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
