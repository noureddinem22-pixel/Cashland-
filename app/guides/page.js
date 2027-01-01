import Link from "next/link";
import { GUIDE_ARTICLES, GUIDES_INDEX } from "../../lib/guides/articles.js";
import FunnelTracker from "../funnel-tracker.js";
import PricingFooterLink from "../pricing-footer-link.js";
import { buildWebPageJsonLd } from "../../lib/seo/page-jsonld.js";
import { serializeJsonLd } from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";

export const dynamic = "force-static";

export function generateMetadata() {
  return {
    title: GUIDES_INDEX.metaTitle,
    description: GUIDES_INDEX.metaDescription,
    alternates: {
      canonical: "/guides",
      languages: {
        fr: "/guides",
        en: "/en/guides",
        es: "/es/guides",
        "x-default": "/guides",
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: GUIDES_INDEX.metaTitle,
      description: GUIDES_INDEX.metaDescription,
      url: "/guides",
      siteName: "DAHKA IA",
      locale: "fr_FR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: GUIDES_INDEX.metaTitle,
      description: GUIDES_INDEX.metaDescription,
    },
  };
}

export default function GuidesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildWebPageJsonLd({
              path: "/guides",
              name: GUIDES_INDEX.metaTitle,
              description: GUIDES_INDEX.metaDescription,
              locale: "fr",
              siteUrl: getSiteUrl(),
              type: "CollectionPage",
            }),
          ),
        }}
      />
      <main id="contenu" tabIndex={-1} className="shell marketing" lang="fr">
        <FunnelTracker event="guides_view" />
        <header className="top">
          <Link className="brand" href="/">
            DAHKA IA
          </Link>
          <div className="top-actions">
            <Link className="plan-cta secondary" href="/en/guides" hrefLang="en">
              English guides
            </Link>
            <Link className="plan-cta secondary" href="/commerce-guardian">
              Commerce Guardian
            </Link>
          </div>
        </header>

        <article className="marketing-body">
          <p className="eyebrow">Guides Commerce Guardian</p>
          <h1>{GUIDES_INDEX.title}</h1>
          <p className="marketing-lead">{GUIDES_INDEX.lead}</p>

          <ul className="marketing-highlights">
            {GUIDE_ARTICLES.map((article) => (
              <li key={article.slug}>
                <Link className="foot-link" href={`/guides/${article.slug}`}>
                  {article.title}
                </Link>
                <p>{article.metaDescription}</p>
              </li>
            ))}
          </ul>

          <div className="marketing-cta-row">
            <Link className="plan-cta" href="/commerce-guardian">
              Tester mon catalogue gratuitement
            </Link>
            <Link
              className="plan-cta secondary"
              href="/commerce-guardian#exemple-rapport"
            >
              Voir un exemple de rapport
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
          <PricingFooterLink />
        </footer>
      </main>
    </>
  );
}
