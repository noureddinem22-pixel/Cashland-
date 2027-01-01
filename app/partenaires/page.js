import Link from "next/link";
import { PARTNERS_PAGE } from "../../lib/growth/techniques.js";
import { EXAMPLE_REPORT_HREF, PILOT_HREF } from "../../lib/commerce-guardian/example.js";
import FunnelTracker from "../funnel-tracker.js";
import PricingFooterLink from "../pricing-footer-link.js";
import { buildWebPageJsonLd } from "../../lib/seo/page-jsonld.js";
import { serializeJsonLd } from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return {
    title: PARTNERS_PAGE.metaTitle,
    description: PARTNERS_PAGE.metaDescription,
    alternates: { canonical: PARTNERS_PAGE.path },
    robots: { index: true, follow: true },
    openGraph: {
      title: PARTNERS_PAGE.metaTitle,
      description: PARTNERS_PAGE.metaDescription,
      url: PARTNERS_PAGE.path,
      siteName: "DAHKA IA",
      locale: "fr_FR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: PARTNERS_PAGE.metaTitle,
      description: PARTNERS_PAGE.metaDescription,
    },
  };
}

export default function PartenairesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildWebPageJsonLd({
              path: "/partenaires",
              name: PARTNERS_PAGE.metaTitle,
              description: PARTNERS_PAGE.metaDescription,
              locale: "fr",
              siteUrl: getSiteUrl(),
              type: "WebPage",
            }),
          ),
        }}
      />
      <main id="contenu" tabIndex={-1} className="shell marketing" lang="fr">
        <FunnelTracker event="partenaires_view" />
        <header className="top">
          <Link className="brand" href="/">
            DAHKA IA
          </Link>
          <div className="top-actions">
            <Link className="plan-cta secondary" href="/commerce-guardian">
              Commerce Guardian
            </Link>
          </div>
        </header>

        <article className="marketing-body">
          <p className="eyebrow">{PARTNERS_PAGE.eyebrow}</p>
          <h1>{PARTNERS_PAGE.title}</h1>
          <p className="marketing-lead">{PARTNERS_PAGE.lead}</p>

          <div className="marketing-cta-row">
            <Link className="plan-cta" href="/commerce-guardian">
              {PARTNERS_PAGE.ctaTest}
            </Link>
            <Link className="plan-cta secondary" href={EXAMPLE_REPORT_HREF}>
              {PARTNERS_PAGE.ctaExample}
            </Link>
          </div>

          <ul className="marketing-highlights">
            {PARTNERS_PAGE.benefits.map((benefit) => (
              <li key={benefit.title}>
                <strong>{benefit.title}</strong>
                <p>{benefit.body}</p>
              </li>
            ))}
          </ul>

          <section className="mn-panel" aria-labelledby="partenaires-etapes">
            <h2 id="partenaires-etapes">Comment ça se passe</h2>
            <ol>
              {PARTNERS_PAGE.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="muted">{PARTNERS_PAGE.honesty}</p>
            <div className="marketing-cta-row">
              <Link className="plan-cta" href={PILOT_HREF}>
                {PARTNERS_PAGE.ctaContact}
              </Link>
              <Link className="plan-cta secondary" href="/checklist-catalogue">
                Checklist des 14 contrôles
              </Link>
            </div>
          </section>
        </article>

        <footer className="foot">
          <Link className="foot-link" href="/">
            Accueil
          </Link>
          {" · "}
          <Link className="foot-link" href="/services">
            Services
          </Link>
          {" · "}
          <Link className="foot-link" href="/commerce-guardian">
            Commerce Guardian
          </Link>
          {" · "}
          <Link className="foot-link" href="/guides">
            Guides
          </Link>
          {" · "}
          <Link className="foot-link" href="/dahka-exchange">
            DAHKA Exchange
          </Link>
          {" · "}
          <Link className="foot-link" href="/affiliation">
            Affiliation
          </Link>
          {" · "}
          <PricingFooterLink />
        </footer>
      </main>
    </>
  );
}
