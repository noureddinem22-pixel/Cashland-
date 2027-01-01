import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  SCHEMA_BRANCHES,
  SCHEMA_ES_PATH,
  SCHEMA_PATH,
  SCHEMA_PT_PATH,
  getSchemaCopy,
  summarizeSchema,
} from "../../lib/schema-architecture.js";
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
  const copy = getSchemaCopy(locale);
  const canonical =
    locale === "es" ? SCHEMA_ES_PATH : locale === "pt" ? SCHEMA_PT_PATH : SCHEMA_PATH;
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
        fr: SCHEMA_PATH,
        es: SCHEMA_ES_PATH,
        pt: SCHEMA_PT_PATH,
        "x-default": SCHEMA_PATH,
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

export default async function SchemaPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getSchemaCopy(locale);
  const summary = summarizeSchema();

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

      <FunnelTracker event="schema_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="schema_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="schema_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="schema_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="schema_audit_click"
            className="plan-cta secondary"
            href="/audit-finalisation"
          >
            {copy.ctaAudit}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="schema-summary">
          <h2 id="schema-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.branches} {copy.branchesLabel} · {summary.leaves} {copy.leavesLabel} · {summary.readinessPct} % {copy.readinessLabel} · {summary.byStatus.confirmed} {copy.confirmedLabel} · {summary.byStatus.prepared} {copy.preparedLabel} · {summary.byStatus.toVerify} {copy.toVerifyLabel} · {summary.byStatus.blocked} {copy.blockedLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="schema-branches">
          <h2 id="schema-branches">{copy.branchesTitle}</h2>
          <p>DAHKA ONE UNIVERSE → NEXUS CONTROL TOWER</p>
          {SCHEMA_BRANCHES.map((entry) => (
            <section
              key={entry.id}
              className="mn-panel"
              aria-labelledby={`schema-branch-${entry.id}`}
            >
              <h3 id={`schema-branch-${entry.id}`}>
                {copy.branchNames[entry.id]} — {copy.statuses[entry.status]}
              </h3>
              <ul>
                {entry.leaves.map((item) => (
                  <li key={item.id}>
                    {item.path ? (
                      <FunnelLink event="schema_leaf_click" href={item.path}>
                        {item.name}
                      </FunnelLink>
                    ) : (
                      item.name
                    )}{" "}
                    — {copy.statuses[item.status]}
                  </li>
                ))}
              </ul>
              <div className="marketing-cta-row">
                <FunnelLink
                  event="schema_branch_click"
                  className="plan-cta secondary"
                  href={entry.path}
                >
                  {copy.branchNames[entry.id]}
                </FunnelLink>
              </div>
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="schema-method">
          <h2 id="schema-method">{copy.methodTitle}</h2>
          <p>{copy.methodBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="schema-gates">
          <h2 id="schema-gates">{copy.gatesTitle}</h2>
          <p>{copy.gatesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="schema-honest">
          <h2 id="schema-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/audit-finalisation">
          Audit et finalisation
        </Link>
        {" · "}
        <Link className="foot-link" href="/finition-experte">
          Finition experte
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
