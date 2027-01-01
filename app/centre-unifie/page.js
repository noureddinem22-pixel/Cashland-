import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  CENTRE_ES_PATH,
  CENTRE_PATH,
  CENTRE_PILLARS,
  CENTRE_PT_PATH,
  CENTRE_ROLES,
  getCentreCopy,
  summarizeCentre,
} from "../../lib/centre-unifie.js";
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
  const copy = getCentreCopy(locale);
  const canonical =
    locale === "es" ? CENTRE_ES_PATH : locale === "pt" ? CENTRE_PT_PATH : CENTRE_PATH;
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
        fr: CENTRE_PATH,
        es: CENTRE_ES_PATH,
        pt: CENTRE_PT_PATH,
        "x-default": CENTRE_PATH,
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

export default async function CentrePage({ forcedLocale } = {}) {
  const locale = await currentLocale(forcedLocale);
  const messages = getMessages(locale === "es" || locale === "pt" ? "fr" : locale);
  const copy = getCentreCopy(locale);
  const summary = summarizeCentre();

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

      <FunnelTracker event="centre_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="centre_quote_click"
            className="plan-cta"
            href="/services?offer=commerce-guardian#devis"
          >
            {copy.ctaQuote}
          </FunnelLink>
          <FunnelLink
            event="centre_test_click"
            className="plan-cta secondary"
            href="/commerce-guardian#exemple-rapport"
          >
            {copy.ctaTest}
          </FunnelLink>
          <FunnelLink
            event="centre_tower_click"
            className="plan-cta secondary"
            href="/nexus-control-tower"
          >
            {copy.ctaTower}
          </FunnelLink>
          <FunnelLink
            event="centre_aura_click"
            className="plan-cta secondary"
            href="/aura-capital"
          >
            {copy.ctaAura}
          </FunnelLink>
        </div>

        <section className="mn-panel" aria-labelledby="centre-summary">
          <h2 id="centre-summary">{copy.summaryTitle}</h2>
          <p>
            {summary.pillars} {copy.pillarsLabel} · {summary.roles}{" "}
            {copy.rolesLabel} · {summary.rolesByStatus.proven} {copy.provenLabel} ·{" "}
            {summary.rolesByStatus.prepared} {copy.preparedLabel} ·{" "}
            {summary.rolesByStatus.absent} {copy.absentLabel} ·{" "}
            {summary.decisions.transform} {copy.transformLabel} ·{" "}
            {summary.decisions.prepare} {copy.prepareLabel} ·{" "}
            {summary.decisions.freeze} {copy.freezeLabel} · 0,00 €{" "}
            {copy.revenueLabel}
          </p>
        </section>

        <section aria-labelledby="centre-pillars">
          <h2 id="centre-pillars">{copy.pillarsTitle}</h2>
          {CENTRE_PILLARS.map((item) => (
            <section key={item.id} className="mn-panel" aria-labelledby={`centre-${item.id}`}>
              <h3 id={`centre-${item.id}`}>
                {copy.pillarNames[item.id]} — {copy.statuses[item.status]}
              </h3>
              <div className="marketing-cta-row">
                <FunnelLink
                  event="centre_pillar_click"
                  className="plan-cta secondary"
                  href={item.path}
                >
                  {copy.pillarNames[item.id]}
                </FunnelLink>
              </div>
            </section>
          ))}
        </section>

        <section aria-labelledby="centre-roles">
          <h2 id="centre-roles">{copy.rolesTitle}</h2>
          {CENTRE_ROLES.map((item) => (
            <section key={item.id} className="mn-panel" aria-labelledby={`centre-role-${item.id}`}>
              <h3 id={`centre-role-${item.id}`}>
                {copy.roleNames[item.id]} — {copy.statuses[item.status]}
              </h3>
              <div className="marketing-cta-row">
                <FunnelLink
                  event="centre_role_click"
                  className="plan-cta secondary"
                  href={item.path}
                >
                  {copy.roleNames[item.id]}
                </FunnelLink>
              </div>
            </section>
          ))}
        </section>

        <section aria-labelledby="centre-portfolio">
          <h2 id="centre-portfolio">{copy.portfolioTitle}</h2>
          <p>{copy.portfolioBody}</p>
          {summary.portfolio.map((project) => (
            <section
              key={project.id}
              className="mn-panel"
              aria-labelledby={`centre-project-${project.id}`}
            >
              <h3 id={`centre-project-${project.id}`}>
                {copy.projectNames[project.id]} — {project.priority}/100 —{" "}
                {copy.decisions[project.decision]}
              </h3>
              <div className="marketing-cta-row">
                <FunnelLink
                  event="centre_project_click"
                  className="plan-cta secondary"
                  href={project.path}
                >
                  {copy.projectNames[project.id]}
                </FunnelLink>
              </div>
            </section>
          ))}
        </section>

        <section className="mn-panel" aria-labelledby="centre-honest">
          <h2 id="centre-honest">{copy.honestTitle}</h2>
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
        <Link className="foot-link" href="/nexus-control-tower">
          Tour de contrôle
        </Link>
        {" · "}
        <Link className="foot-link" href="/aura-capital">
          AURA CAPITAL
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
        <PricingFooterLink />
      </footer>
    </main>
  );
}
