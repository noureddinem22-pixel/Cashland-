import Link from "next/link";
import { GUIDE_ARTICLES_EN, GUIDES_INDEX_EN } from "../../../lib/guides/articles-en.js";
import FunnelTracker from "../../funnel-tracker.js";
import PricingFooterLink from "../../pricing-footer-link.js";

export function generateMetadata() {
  return {
    title: GUIDES_INDEX_EN.metaTitle,
    description: GUIDES_INDEX_EN.metaDescription,
    alternates: {
      canonical: "/en/guides",
      languages: { fr: "/guides", en: "/en/guides", es: "/es/guides", "x-default": "/guides" },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: GUIDES_INDEX_EN.metaTitle,
      description: GUIDES_INDEX_EN.metaDescription,
      url: "/en/guides",
      siteName: "DAHKA IA",
      locale: "en_GB",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: GUIDES_INDEX_EN.metaTitle,
      description: GUIDES_INDEX_EN.metaDescription,
    },
  };
}

export default function GuidesPageEn() {
  return (
    <main id="contenu" tabIndex={-1} className="shell marketing" lang="en">
      <FunnelTracker event="guides_view" />
      <header className="top">
        <Link className="brand" href="/">
          DAHKA IA
        </Link>
        <div className="top-actions">
          <Link className="plan-cta secondary" href="/guides" hrefLang="fr">
            Guides en français
          </Link>
          <Link className="plan-cta secondary" href="/commerce-guardian">
            Commerce Guardian
          </Link>
        </div>
      </header>

      <article className="marketing-body">
        <p className="eyebrow">Commerce Guardian guides</p>
        <h1>{GUIDES_INDEX_EN.title}</h1>
        <p className="marketing-lead">{GUIDES_INDEX_EN.lead}</p>

        <ul className="marketing-highlights">
          {GUIDE_ARTICLES_EN.map((article) => (
            <li key={article.slug}>
              <Link className="foot-link" href={`/en/guides/${article.slug}`}>
                {article.title}
              </Link>
              <p>{article.metaDescription}</p>
            </li>
          ))}
        </ul>

        <div className="marketing-cta-row">
          <Link className="plan-cta" href="/commerce-guardian">
            Check my catalogue for free
          </Link>
          <Link className="plan-cta secondary" href="/commerce-guardian#exemple-rapport">
            See a sample report
          </Link>
        </div>
      </article>

      <footer className="foot">
        <Link className="foot-link" href="/">
          Home
        </Link>
        {" · "}
        <Link className="foot-link" href="/tarifs-commerce-guardian">
          Pricing
        </Link>
        {" · "}
        <Link className="foot-link" href="/commerce-guardian">
          Commerce Guardian
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
