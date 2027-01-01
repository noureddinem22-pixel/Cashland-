import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getGuardianCopy } from "../../lib/commerce-guardian/copy.js";
import {
  EXAMPLE_REPORT_HREF,
  PILOT_HREF,
  buildExampleReport,
} from "../../lib/commerce-guardian/example.js";
import LocaleSwitcher from "../locale-switcher.js";
import { REFERRAL_BLOCK } from "../../lib/growth/techniques.js";
import GuardianClient from "./guardian-client.js";
import { FunnelLink } from "../funnel-tracker.js";
import CashAppsLinks from "../cash-apps-links.js";
import PricingFooterLink from "../pricing-footer-link.js";
import { buildWebPageJsonLd } from "../../lib/seo/page-jsonld.js";
import { serializeJsonLd } from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const copy = getGuardianCopy(locale);
  const ogLocale =
    locale === "en" ? "en_US" : locale === "ar" || locale === "dz" ? "ar_DZ" : "fr_FR";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: {
      canonical: "/commerce-guardian",
      languages: {
        fr: "/commerce-guardian",
        es: "/es/commerce-guardian",
        pt: "/pt/commerce-guardian",
        "x-default": "/commerce-guardian",
      },
    },
    // Produit en production et validé pour la découverte : page indexable,
    // présente dans le sitemap et autorisée par robots.txt.
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: "/commerce-guardian",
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

// forcedLocale : routes dédiées /es/commerce-guardian et /pt/commerce-guardian.
// Le sélecteur global reste FR/EN/AR/DZ (cookie) tant que tout le site
// n'est pas traduit en ES/PT ; ces routes ne l'affichent donc pas.
export default async function CommerceGuardianPage({
  forcedLocale,
  path = "/commerce-guardian",
} = {}) {
  const locale = forcedLocale || (await currentLocale());
  const messages = getMessages(locale);
  const copy = getGuardianCopy(locale);
  const example = buildExampleReport(locale);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildWebPageJsonLd({
              path,
              name: copy.metaTitle,
              description: copy.metaDescription,
              locale,
              siteUrl: getSiteUrl(),
              type: "WebPage",
            }),
          ),
        }}
      />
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
            {forcedLocale ? (
              <>
                <Link
                  className="plan-cta secondary"
                  href="/commerce-guardian"
                  hrefLang="fr"
                >
                  FR
                </Link>
                <Link
                  className="plan-cta secondary"
                  href="/es/commerce-guardian"
                  hrefLang="es"
                >
                  ES
                </Link>
                <Link
                  className="plan-cta secondary"
                  href="/pt/commerce-guardian"
                  hrefLang="pt"
                >
                  PT
                </Link>
              </>
            ) : (
              <LocaleSwitcher />
            )}
            <Link className="plan-cta secondary" href="/services">
              {copy.backServices}
            </Link>
          </div>
        </header>

        <article className="marketing-body">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
          <p className="marketing-lead">{copy.lead}</p>
          <div className="marketing-cta-row">
            <FunnelLink event="pilot_click" className="plan-cta" href={PILOT_HREF}>
              {copy.pilotCta}
            </FunnelLink>
            <Link
              className="plan-cta secondary"
              href={
                forcedLocale
                  ? `/${forcedLocale}/commerce-guardian#exemple-rapport`
                  : EXAMPLE_REPORT_HREF
              }
            >
              {copy.exampleTitle}
            </Link>
          </div>
          <p className="muted">{copy.pilotDetail}</p>

          <GuardianClient locale={locale} />

          <section
            id="exemple-rapport"
            className="mn-panel"
            aria-labelledby="guardian-example"
          >
            <h2 id="guardian-example">{copy.exampleTitle}</h2>
            <p>{copy.exampleLead}</p>
            <p className="muted">{copy.exampleNote}</p>
            <h3>
              {copy.scoreTitle} : {example.score}/100 — {example.label}
            </h3>
            <p>
              {example.analyzedProducts} {copy.analyzed}
            </p>
            <p>
              {copy.critical} : {example.counts.critical} · {copy.major} :{" "}
              {example.counts.major} · {copy.minor} : {example.counts.minor}
            </p>
            {example.topFixes.length > 0 ? (
              <>
                <h3>{copy.topFixes}</h3>
                <ol>
                  {example.topFixes.map((rule) => (
                    <li key={rule.ruleId}>
                      <strong>
                        {rule.ruleId} — {rule.name}
                      </strong>{" "}
                      ({rule.affectedProducts}) : {rule.action}
                    </li>
                  ))}
                </ol>
              </>
            ) : null}
            <h3>
              {copy.findings} ({example.findings.length})
            </h3>
            <ul>
              {example.findings.map((finding, index) => (
                <li key={`${finding.ruleId}-${finding.productTitle}-${index}`}>
                  <strong>
                    [{finding.ruleId}] {finding.productTitle}
                    {finding.sku ? ` · ${finding.sku}` : ""}
                  </strong>
                  <br />
                  {finding.message}
                  <br />
                  <em>
                    {copy.actionLabel} : {finding.action}
                  </em>
                </li>
              ))}
            </ul>
            <p className="muted">{copy.howScore}</p>
            <div className="marketing-cta-row">
              <FunnelLink event="pilot_click" className="plan-cta" href={PILOT_HREF}>
                {copy.pilotCta}
              </FunnelLink>
            </div>
          </section>

          <section className="mn-panel" aria-labelledby="guardian-offer">
            <h2 id="guardian-offer">{copy.offerTitle}</h2>
            <p>{copy.offerLead}</p>
            <h3>{copy.offerPilotTitle}</h3>
            <p>{copy.offerPilotBody}</p>
            <h3>{copy.offerSubTitle}</h3>
            <p>{copy.offerSubBody}</p>
            <h3>{copy.offerLimitsTitle}</h3>
            <p className="muted">{copy.offerLimits}</p>
            <div className="marketing-cta-row">
              <FunnelLink event="pilot_click" className="plan-cta" href={PILOT_HREF}>
                {copy.pilotCta}
              </FunnelLink>
            </div>
          </section>

          <section className="mn-panel" aria-labelledby="guardian-trust">
            <h2 id="guardian-trust">{copy.trustTitle}</h2>
            <p>{copy.trustBody}</p>
            <p className="muted">{copy.trustPending}</p>
          </section>

          {locale === "fr" ? (
            <section className="mn-panel" aria-labelledby="guardian-referral">
              <h2 id="guardian-referral">{REFERRAL_BLOCK.title}</h2>
              <p>{REFERRAL_BLOCK.body}</p>
              <div className="marketing-cta-row">
                <FunnelLink
                  event="checklist_click"
                  className="plan-cta secondary"
                  href="/checklist-catalogue"
                >
                  {REFERRAL_BLOCK.ctaChecklist}
                </FunnelLink>
                <FunnelLink
                  event="partenaires_click"
                  className="plan-cta secondary"
                  href="/partenaires"
                >
                  {REFERRAL_BLOCK.ctaPartners}
                </FunnelLink>
              </div>
            </section>
          ) : null}

          <section className="mn-panel" aria-labelledby="guardian-faq">
            <h2 id="guardian-faq">{copy.faqTitle}</h2>
            {copy.faq.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </section>

          <CashAppsLinks locale={locale} currentId="commerce-guardian" />

          <section className="mn-panel" aria-labelledby="guardian-contact">
            <h2 id="guardian-contact">{copy.contactTitle}</h2>
            <p>{copy.contactDetail}</p>
            <div className="marketing-cta-row">
              <FunnelLink event="pilot_click" className="plan-cta" href={PILOT_HREF}>
                {copy.contactCta}
              </FunnelLink>
            </div>
          </section>
        </article>

        <footer className="foot">
          <span>{copy.footerNote}</span>
          {" · "}
          <Link className="foot-link" href="/">
            {copy.backHome}
          </Link>
          {" · "}
          <Link className="foot-link" href="/services">
            {copy.backServices}
          </Link>
          {" · "}
          <Link
            className="foot-link"
            href={locale === "es" ? "/es/guides" : "/guides"}
            hrefLang={locale === "es" ? "es" : undefined}
          >
            {locale === "es" ? "Guías" : locale === "pt" ? "Guias" : "Guides"}
          </Link>
          {" · "}
          <Link
            className="foot-link"
            href={
              locale === "es"
                ? "/es/precios-commerce-guardian"
                : locale === "pt"
                  ? "/pt/precos-commerce-guardian"
                  : "/tarifs-commerce-guardian"
            }
          >
            {locale === "es" ? "Precios" : locale === "pt" ? "Preços" : "Tarifs"}
          </Link>
          {" · "}
          <Link className="foot-link" href="/checklist-catalogue">
            Checklist
          </Link>
          {" · "}
          <Link className="foot-link" href="/partenaires">
            Partenaires
          </Link>
          {" · "}
          <Link className="foot-link" href="/badge-dahka-score">
            Badge DAHKA Score
          </Link>
          {" · "}
          <PricingFooterLink />
        </footer>
      </main>
    </>
  );
}
