import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  MISSION_ES_PATH,
  MISSION_GROUPS,
  MISSION_PATH,
  MISSION_PT_PATH,
  getMissionCopy,
  summarizeMission,
} from "../../lib/master-engineering-mission.js";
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
  const copy = getMissionCopy(locale);
  const canonical =
    locale === "es" ? MISSION_ES_PATH : locale === "pt" ? MISSION_PT_PATH : MISSION_PATH;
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
        fr: MISSION_PATH,
        es: MISSION_ES_PATH,
        pt: MISSION_PT_PATH,
        "x-default": MISSION_PATH,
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

export default async function MissionPage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getMissionCopy(locale);
  const summary = summarizeMission();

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

      <FunnelTracker event="master_mission_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="master_mission_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="master_mission_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="master_mission_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="master_mission_universe_click"
            className="plan-cta secondary"
            href="/dahka-one-universe"
          >
            {copy.ctaUniverse}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="mission-summary">
          <h2 id="mission-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.total} {copy.itemsLabel} · {summary.groups} {copy.groupsLabel} ·{" "}
            {summary.phases} {copy.phasesLabel} · {summary.byStatus.confirmed}{" "}
            {copy.statuses.confirmed} · {summary.byStatus.prepared}{" "}
            {copy.statuses.prepared} · {summary.byStatus.to_verify}{" "}
            {copy.statuses.to_verify} · {summary.byStatus.blocked}{" "}
            {copy.statuses.blocked} · {summary.readinessPct} % {copy.readinessLabel} ·
            0,00 € {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="mission-groups">
          <h2 id="mission-groups">{copy.groupsTitle}</h2>
          <p>{copy.groupsBody}</p>
          {MISSION_GROUPS.map((group) => (
            <div key={group.id}>
              <h3>{copy.groups[group.id]}</h3>
              <ul>
                {group.items.map((entry) => (
                  <li key={entry.id}>
                    {entry.href ? (
                      <FunnelLink event="master_mission_item_click" href={entry.href}>
                        {entry.name}
                      </FunnelLink>
                    ) : (
                      entry.name
                    )}{" "}
                    — {copy.statuses[entry.status]}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="mission-priorities">
          <h2 id="mission-priorities">{copy.prioritiesTitle}</h2>
          <p>{copy.prioritiesBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="mission-protocol">
          <h2 id="mission-protocol">{copy.protocolTitle}</h2>
          <p>{copy.protocolBody}</p>
        </section>

        <section className="mn-panel" aria-labelledby="mission-honest">
          <h2 id="mission-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/developper-revenus">
          Développer les revenus
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-one-universe">
          DAHKA ONE UNIVERSE
        </Link>
        {" · "}
        <FunnelLink event="master_mission_disclosure_click" href="/affiliation">
          Affiliation
        </FunnelLink>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
