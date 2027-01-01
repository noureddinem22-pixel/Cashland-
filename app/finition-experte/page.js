import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  FINISH_DOMAINS,
  FINISH_ES_PATH,
  FINISH_PATH,
  
  
  FINISH_PT_PATH,
  getFinishCopy,
  summarizeFinish,
} from "../../lib/finition-experte.js";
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
  const copy = getFinishCopy(locale);
  const canonical =
    locale === "es" ? FINISH_ES_PATH : locale === "pt" ? FINISH_PT_PATH : FINISH_PATH;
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
        fr: FINISH_PATH,
        es: FINISH_ES_PATH,
        pt: FINISH_PT_PATH,
        "x-default": FINISH_PATH,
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

export default async function FinishPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getFinishCopy(locale);
  const summary = summarizeFinish();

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

      <FunnelTracker event="finish_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="finish_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="finish_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="finish_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="finish_build_click"
            className="plan-cta secondary"
            href="/construire-one-universe"
          >
            {copy.ctaBuild}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="finish-summary">
          <h2 id="finish-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.domains} {copy.domainsLabel} · {summary.readinessPct} %{" "}
            {copy.readinessLabel} · {summary.byStatus.proven}{" "}
            {copy.provenLabel} · {summary.byStatus.prepared}{" "}
            {copy.preparedLabel} · {summary.byStatus.blocked}{" "}
            {copy.blockedLabel} · {summary.itemsDocumented}/{summary.itemsTotal}{" "}
            {copy.itemsLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="finish-domains">
          <h2 id="finish-domains">{copy.domainsTitle}</h2>
          {FINISH_DOMAINS.map((entry) => (
            <section
              key={entry.id}
              className="mn-panel"
              aria-labelledby={`finish-domain-${entry.id}`}
            >
              <h3 id={`finish-domain-${entry.id}`}>
                {copy.domainNames[entry.id]} — {copy.statuses[entry.status]} ·{" "}
                {entry.documented}/{entry.items}
              </h3>
              {entry.path ? (
                <div className="marketing-cta-row">
                  <FunnelLink
                    event="finish_domain_click"
                    className="plan-cta secondary"
                    href={entry.path}
                  >
                    {copy.domainNames[entry.id]}
                  </FunnelLink>
                </div>
              ) : null}
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="finish-method">
          <h2 id="finish-method">{copy.methodTitle}</h2>
          <p>{copy.methodBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="finish-gates">
          <h2 id="finish-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="finish-honest">
          <h2 id="finish-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/systemes-mise-en-oeuvre">
          Systèmes de mise en œuvre
        </Link>
        {" · "}
        <Link className="foot-link" href="/plateforme-one-universe">
          Plateforme ONE UNIVERSE
        </Link>
        {" · "}
        <Link className="foot-link" href="/aura-capital">
          AURA CAPITAL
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
