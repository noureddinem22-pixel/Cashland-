import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  FLOW_ES_PATH,
  FLOW_STEPS,
  FLOW_PATH,
  FLOW_PT_PATH,
  getFlowCopy,
  summarizeFlow,
} from "../../lib/flux-one-universe.js";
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
  const copy = getFlowCopy(locale);
  const canonical =
    locale === "es" ? FLOW_ES_PATH : locale === "pt" ? FLOW_PT_PATH : FLOW_PATH;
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
        fr: FLOW_PATH,
        es: FLOW_ES_PATH,
        pt: FLOW_PT_PATH,
        "x-default": FLOW_PATH,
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

export default async function FlowPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getFlowCopy(locale);
  const summary = summarizeFlow();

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

      <FunnelTracker event="flux_universe_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="flux_universe_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="flux_universe_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="flux_universe_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="flux_universe_universe_click"
            className="plan-cta secondary"
            href="/dahka-one-universe"
          >
            {copy.ctaUniverse}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="flow-summary">
          <h2 id="flow-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.steps} {copy.stepsLabel} ·{" "}
            {summary.byStatus.proven} {copy.statuses.proven} ·{" "}
            {summary.byStatus.prepared} {copy.statuses.prepared} ·{" "}
            {summary.byStatus.blocked} {copy.statuses.blocked} · {summary.byStatus.unknown} {copy.statuses.unknown} ·{" "}
            {summary.readinessPct} %{" "}
            {copy.readinessLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="flow-steps">
          <h2 id="flow-steps">{copy.stepsTitle}</h2>
          <p>{copy.stepsBody}</p>
          <ul>
            {FLOW_STEPS.map((entry) => (
              <li key={entry.id}>
                {entry.href ? (
                  <FunnelLink event="flux_universe_item_click" href={entry.href}>
                    {copy.steps[entry.id]}
                  </FunnelLink>
                ) : (
                  copy.steps[entry.id]
                )}{" "}
                — {copy.statuses[entry.status]}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="flow-gate">
          <h2 id="flow-gate">{copy.gateTitle}</h2>
          <p>{copy.gateBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="flow-honest">
          <h2 id="flow-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/revue-experte-finale">
          Revue experte finale
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-one-universe">
          DAHKA ONE UNIVERSE
        </Link>
        {" · "}
        <FunnelLink event="flux_universe_disclosure_click" href="/affiliation">
          Affiliation
        </FunnelLink>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
