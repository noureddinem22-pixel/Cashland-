import Link from "next/link";
import { CHECKLIST_PAGE, checklistItems } from "../../lib/growth/techniques.js";
import { EXAMPLE_REPORT_HREF } from "../../lib/commerce-guardian/example.js";
import FunnelTracker, { FunnelLink } from "../funnel-tracker.js";
import PricingFooterLink from "../pricing-footer-link.js";
import { buildWebPageJsonLd } from "../../lib/seo/page-jsonld.js";
import { serializeJsonLd } from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return {
    title: CHECKLIST_PAGE.metaTitle,
    description: CHECKLIST_PAGE.metaDescription,
    alternates: { canonical: CHECKLIST_PAGE.path },
    robots: { index: true, follow: true },
    openGraph: {
      title: CHECKLIST_PAGE.metaTitle,
      description: CHECKLIST_PAGE.metaDescription,
      url: CHECKLIST_PAGE.path,
      siteName: "DAHKA IA",
      locale: "fr_FR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: CHECKLIST_PAGE.metaTitle,
      description: CHECKLIST_PAGE.metaDescription,
    },
  };
}

const SEVERITY_LABEL = { critical: "Critique", major: "Majeure", minor: "Mineure" };

export default function ChecklistCataloguePage() {
  const items = checklistItems("fr");
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildWebPageJsonLd({
              path: "/checklist-catalogue",
              name: CHECKLIST_PAGE.metaTitle,
              description: CHECKLIST_PAGE.metaDescription,
              locale: "fr",
              siteUrl: getSiteUrl(),
              type: "WebPage",
            }),
          ),
        }}
      />
      <main id="contenu" tabIndex={-1} className="shell marketing" lang="fr">
        <FunnelTracker event="checklist_view" />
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
          <p className="eyebrow">{CHECKLIST_PAGE.eyebrow}</p>
          <h1>{CHECKLIST_PAGE.title}</h1>
          <p className="marketing-lead">{CHECKLIST_PAGE.lead}</p>
          <p className="muted">{CHECKLIST_PAGE.noGate}</p>

          <div className="marketing-cta-row">
            <Link className="plan-cta" href="/commerce-guardian">
              {CHECKLIST_PAGE.ctaTest}
            </Link>
            <FunnelLink
              event="checklist_download"
              className="plan-cta secondary"
              href="/checklist-catalogue/telecharger"
              download
            >
              {CHECKLIST_PAGE.ctaDownload}
            </FunnelLink>
            <Link className="plan-cta secondary" href={EXAMPLE_REPORT_HREF}>
              {CHECKLIST_PAGE.ctaExample}
            </Link>
          </div>

          <ol className="marketing-highlights">
            {items.map((item) => (
              <li key={item.id}>
                <strong>
                  {item.id} — {item.name}
                </strong>{" "}
                <span className="muted">
                  ({SEVERITY_LABEL[item.severity] ?? item.severity})
                </span>
                <p>{item.message}</p>
                <p>
                  <em>Action : {item.action}</em>
                </p>
              </li>
            ))}
          </ol>

          <div className="marketing-cta-row">
            <Link className="plan-cta" href="/commerce-guardian">
              {CHECKLIST_PAGE.ctaTest}
            </Link>
            <Link className="plan-cta secondary" href="/partenaires">
              Programme partenaires agences
            </Link>
          </div>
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
          <PricingFooterLink />
        </footer>
      </main>
    </>
  );
}
