import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  PROMPT_ES_PATH,
  PROMPT_CYCLE,
  PROMPT_PROJECTS,
  PROMPT_PATH,
  PROMPT_PT_PATH,
  getPromptCopy,
  summarizePrompt,
} from "../../lib/prompt-maitre.js";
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
  const copy = getPromptCopy(locale);
  const canonical =
    locale === "es" ? PROMPT_ES_PATH : locale === "pt" ? PROMPT_PT_PATH : PROMPT_PATH;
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
        fr: PROMPT_PATH,
        es: PROMPT_ES_PATH,
        pt: PROMPT_PT_PATH,
        "x-default": PROMPT_PATH,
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

export default async function PromptPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getPromptCopy(locale);
  const summary = summarizePrompt();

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

      <FunnelTracker event="prompt_maitre_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="prompt_maitre_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="prompt_maitre_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="prompt_maitre_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="prompt_maitre_universe_click"
            className="plan-cta secondary"
            href="/dahka-one-universe"
          >
            {copy.ctaUniverse}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="prompt-summary">
          <h2 id="prompt-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.cycleSteps} {copy.stepsLabel} · {summary.projects}{" "}
            {copy.projectsLabel} · {summary.byStatus.verified}{" "}
            {copy.statuses.verified} · {summary.byStatus.prepared}{" "}
            {copy.statuses.prepared} · {summary.byStatus.blocked}{" "}
            {copy.statuses.blocked} · {summary.byStatus.unknown}{" "}
            {copy.statuses.unknown} · {summary.readinessPct} %{" "}
            {copy.readinessLabel} · 0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="prompt-cycle">
          <h2 id="prompt-cycle">{copy.cycleTitle}</h2>
          <p>{copy.cycleBody}</p>
          <ul>
            {PROMPT_CYCLE.map((entry) => (
              <li key={entry.id}>
                {copy.steps[entry.id]} — {copy.statuses[entry.status]}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="prompt-projects">
          <h2 id="prompt-projects">{copy.projectsTitle}</h2>
          <p>{copy.projectsBody}</p>
          <ul>
            {PROMPT_PROJECTS.map((entry) => (
              <li key={entry.id}>
                {entry.href ? (
                  <FunnelLink event="prompt_maitre_item_click" href={entry.href}>
                    {entry.name}
                  </FunnelLink>
                ) : (
                  entry.name
                )}{" "}
                — {copy.statuses[entry.status]}
              </li>
            ))}
          </ul>
        </section>

        <section className="mn-panel" aria-labelledby="prompt-table">
          <h2 id="prompt-table">{copy.tableTitle}</h2>
          <p>{copy.tableBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="prompt-honest">
          <h2 id="prompt-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/master-engineering-mission">
          MASTER ENGINEERING MISSION
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-one-universe">
          DAHKA ONE UNIVERSE
        </Link>
        {" · "}
        <FunnelLink event="prompt_maitre_disclosure_click" href="/affiliation">
          Affiliation
        </FunnelLink>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
