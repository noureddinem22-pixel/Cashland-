import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  AI_CHANNELS,
  AI_CIRCLES,
  AI_COMMERCE_ES_PATH,
  AI_COMMERCE_PATH,
  AI_COMMERCE_PT_PATH,
  AI_SYSTEMS,
  getAiCommerceCopy,
  summarizeAiCommerce,
} from "../../lib/systemes-ia-commercialisation.js";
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
  const copy = getAiCommerceCopy(locale);
  const canonical =
    locale === "es"
      ? AI_COMMERCE_ES_PATH
      : locale === "pt"
        ? AI_COMMERCE_PT_PATH
        : AI_COMMERCE_PATH;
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
        fr: AI_COMMERCE_PATH,
        es: AI_COMMERCE_ES_PATH,
        pt: AI_COMMERCE_PT_PATH,
        "x-default": AI_COMMERCE_PATH,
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

export default async function AiCommercePage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getAiCommerceCopy(locale);
  const summary = summarizeAiCommerce();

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

      <FunnelTracker event="ai_commerce_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="ai_commerce_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="ai_commerce_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="ai_commerce_ai_click"
            className="plan-cta secondary"
            href="/dahka-ai"
          >
            {copy.ctaAi}
          </FunnelLink>
          <FunnelLink
            event="ai_commerce_intl_click"
            className="plan-cta secondary"
            href="/revenus-international"
          >
            {copy.ctaIntl}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="ai-commerce-summary">
          <h2 id="ai-commerce-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.systems} {copy.systemsLabel} · {summary.channels}{" "}
            {copy.channelsLabel} · {summary.circles} {copy.circlesLabel} ·{" "}
            {summary.readinessPct} % {copy.readinessLabel} ·{" "}
            {summary.byStatus.confirmed} {copy.confirmedLabel} ·{" "}
            {summary.byStatus.prepared} {copy.preparedLabel} ·{" "}
            {summary.byStatus.toVerify} {copy.toVerifyLabel} ·{" "}
            {summary.circleAssets} {copy.assetsLabel} · 0,00 €{" "}
            {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="ai-commerce-systems">
          <h2 id="ai-commerce-systems">{copy.systemsTitle}</h2>
          <p>{copy.systemsBody}</p>
          <ul>
            {AI_SYSTEMS.map((entry) => (
              <li key={entry.id}>
                {entry.path ? (
                  <FunnelLink event="ai_commerce_system_click" href={entry.path}>
                    {copy.systemNames[entry.id]}
                  </FunnelLink>
                ) : (
                  copy.systemNames[entry.id]
                )}{" "}
                — {copy.statuses[entry.status]}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ai-commerce-channels">
          <h2 id="ai-commerce-channels">{copy.channelsTitle}</h2>
          <p>{copy.channelsBody}</p>
          <ul>
            {AI_CHANNELS.map((entry) => (
              <li key={entry.id}>
                <FunnelLink event="ai_commerce_channel_click" href={entry.href}>
                  {copy.channelNames[entry.id]}
                </FunnelLink>{" "}
                — {copy.readiness[entry.readiness]}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ai-commerce-circles">
          <h2 id="ai-commerce-circles">{copy.circlesTitle}</h2>
          <p>{copy.circlesBody}</p>
          <ul>
            {AI_CIRCLES.map((entry) => (
              <li key={entry.id}>
                {copy.circleNames[entry.id]} — {copy.circleStatuses[entry.status]} ·{" "}
                {entry.assets.length} {copy.assetsLabel}
              </li>
            ))}
          </ul>
        </section>

        <section className="mn-panel" aria-labelledby="ai-commerce-gates">
          <h2 id="ai-commerce-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="ai-commerce-honest">
          <h2 id="ai-commerce-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/dahka-ai">
          DAHKA AI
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
        <PricingFooterLink />
      </footer>
    </main>
  );
}
