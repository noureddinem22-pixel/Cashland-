import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  EXCELLENCE_ES_PATH,
  EXCELLENCE_PRINCIPLES,
  EXCELLENCE_PATH,
  EXCELLENCE_PT_PATH,
  getExcellenceCopy,
  summarizeExcellence,
} from "../../lib/excellence-ingenierie.js";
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
  const copy = getExcellenceCopy(locale);
  const canonical =
    locale === "es"
      ? EXCELLENCE_ES_PATH
      : locale === "pt"
        ? EXCELLENCE_PT_PATH
        : EXCELLENCE_PATH;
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
        fr: EXCELLENCE_PATH,
        es: EXCELLENCE_ES_PATH,
        pt: EXCELLENCE_PT_PATH,
        "x-default": EXCELLENCE_PATH,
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

export default async function ExcellencePage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getExcellenceCopy(locale);
  const summary = summarizeExcellence();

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

      <FunnelTracker event="excellence_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="excellence_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="excellence_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="excellence_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="excellence_universe_click"
            className="plan-cta secondary"
            href="/dahka-one-universe"
          >
            {copy.ctaUniverse}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="excellence-summary">
          <h2 id="excellence-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.steps} {copy.stepsLabel} · {summary.byStatus.proven}{" "}
            {copy.statuses.proven} · {summary.byStatus.prepared} {copy.statuses.prepared}{" "}
            · {summary.byStatus.blocked} {copy.statuses.blocked} ·{" "}
            {summary.byStatus.unknown} {copy.statuses.unknown} · {summary.readinessPct} %{" "}
            {copy.readinessLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="excellence-steps">
          <h2 id="excellence-steps">{copy.stepsTitle}</h2>
          <p>{copy.stepsBody}</p>
          <ul>
            {EXCELLENCE_PRINCIPLES.map((entry) => (
              <li key={entry.id}>
                {entry.href ? (
                  <FunnelLink event="excellence_item_click" href={entry.href}>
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

        <section aria-labelledby="excellence-gate">
          <h2 id="excellence-gate">{copy.gateTitle}</h2>
          <p>{copy.gateBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="excellence-honest">
          <h2 id="excellence-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/flux-one-universe">
          Flux ONE UNIVERSE
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-one-universe">
          DAHKA ONE UNIVERSE
        </Link>
        {" · "}
        <FunnelLink event="excellence_disclosure_click" href="/affiliation">
          Affiliation
        </FunnelLink>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
