import Link from "next/link";
import { GUIDE_ARTICLES_ES, GUIDES_INDEX_ES } from "../../../lib/guides/articles-es.js";
import FunnelTracker from "../../funnel-tracker.js";
import PricingFooterLink from "../../pricing-footer-link.js";

export function generateMetadata() {
  return {
    title: GUIDES_INDEX_ES.metaTitle,
    description: GUIDES_INDEX_ES.metaDescription,
    alternates: {
      canonical: "/es/guides",
      languages: { fr: "/guides", en: "/en/guides", es: "/es/guides", "x-default": "/guides" },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: GUIDES_INDEX_ES.metaTitle,
      description: GUIDES_INDEX_ES.metaDescription,
      url: "/es/guides",
      siteName: "DAHKA IA",
      locale: "es_ES",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: GUIDES_INDEX_ES.metaTitle,
      description: GUIDES_INDEX_ES.metaDescription,
    },
  };
}

export default function GuidesPageEs() {
  return (
    <main id="contenu" tabIndex={-1} className="shell marketing" lang="es">
      <FunnelTracker event="guides_view" />
      <header className="top">
        <Link className="brand" href="/">
          DAHKA IA
        </Link>
        <div className="top-actions">
          <Link className="plan-cta secondary" href="/guides" hrefLang="fr">
            Guías en francés
          </Link>
          <Link className="plan-cta secondary" href="/es/commerce-guardian">
            Commerce Guardian
          </Link>
        </div>
      </header>

      <article className="marketing-body">
        <p className="eyebrow">Guías Commerce Guardian</p>
        <h1>{GUIDES_INDEX_ES.title}</h1>
        <p className="marketing-lead">{GUIDES_INDEX_ES.lead}</p>

        <ul className="marketing-highlights">
          {GUIDE_ARTICLES_ES.map((article) => (
            <li key={article.slug}>
              <Link className="foot-link" href={`/es/guides/${article.slug}`}>
                {article.title}
              </Link>
              <p>{article.metaDescription}</p>
            </li>
          ))}
        </ul>

        <div className="marketing-cta-row">
          <Link className="plan-cta" href="/es/commerce-guardian">
            Probar mi catálogo gratis
          </Link>
          <Link className="plan-cta secondary" href="/es/commerce-guardian#exemple-rapport">
            Ver un informe de ejemplo
          </Link>
        </div>
      </article>

      <footer className="foot">
        <Link className="foot-link" href="/">
          Inicio
        </Link>
        {" · "}
        <Link className="foot-link" href="/es/precios-commerce-guardian">
          Precios
        </Link>
        {" · "}
        <Link className="foot-link" href="/es/commerce-guardian">
          Commerce Guardian
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
