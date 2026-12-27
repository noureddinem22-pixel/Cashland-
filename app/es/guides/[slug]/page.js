import Link from "next/link";
import { notFound } from "next/navigation";
import {
  GUIDE_ARTICLES_ES,
  GUIDE_SLUGS_ES,
  getGuideArticleEs,
} from "../../../../lib/guides/articles-es.js";
import { getGuideEnSlugForFr } from "../../../../lib/guides/articles-en.js";
import { serializeJsonLd } from "../../../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../../../lib/site.js";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDE_SLUGS_ES.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = getGuideArticleEs(slug);
  if (!article) return {};
  return {
    title: article.metaTitle,
    description: article.metaDescription,
    keywords: article.keywords,
    alternates: {
      canonical: `/es/guides/${article.slug}`,
      languages: {
        fr: `/guides/${article.frSlug}`,
        en: `/en/guides/${getGuideEnSlugForFr(article.frSlug)}`,
        es: `/es/guides/${article.slug}`,
        "x-default": `/guides/${article.frSlug}`,
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: article.metaTitle,
      description: article.metaDescription,
      url: `/es/guides/${article.slug}`,
      siteName: "DAHKA IA",
      locale: "es_ES",
      type: "article",
    },
    twitter: {
      card: "summary",
      title: article.metaTitle,
      description: article.metaDescription,
    },
  };
}

export default async function GuideArticlePageEs({ params }) {
  const { slug } = await params;
  const article = getGuideArticleEs(slug);
  if (!article) notFound();
  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.metaDescription,
    inLanguage: "es-ES",
    url: `${siteUrl}/en/guides/${article.slug}`,
    author: { "@type": "Organization", name: "DAHKA IA", url: siteUrl },
    publisher: { "@type": "Organization", name: "DAHKA IA", url: siteUrl },
  };
  const otherGuides = GUIDE_ARTICLES_ES.filter((entry) => entry.slug !== article.slug);

  return (
    <main id="contenu" tabIndex={-1} className="shell marketing" lang="es">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <header className="top">
        <Link className="brand" href="/">
          DAHKA IA
        </Link>
        <div className="top-actions">
          <Link className="plan-cta secondary" href={`/guides/${article.frSlug}`} hrefLang="fr">
            Leer en francés
          </Link>
          <Link className="plan-cta secondary" href="/es/guides">
            Todas las guías
          </Link>
          <Link className="plan-cta secondary" href="/es/commerce-guardian">
            Commerce Guardian
          </Link>
        </div>
      </header>

      <article className="marketing-body">
        <p className="eyebrow">{article.eyebrow}</p>
        <h1>{article.title}</h1>
        <p className="marketing-lead">{article.lead}</p>

        {article.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {(section.paragraphs || []).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {section.list ? (
              <ol>
                {section.list.map((item) => (
                  <li key={item.title}>
                    <strong>{item.title}</strong> {item.body}
                  </li>
                ))}
              </ol>
            ) : null}
          </section>
        ))}

        <div className="marketing-cta-row">
          <Link className="plan-cta" href="/es/commerce-guardian">
            {article.ctaLabel}
          </Link>
          <Link className="plan-cta secondary" href="/es/commerce-guardian#exemple-rapport">
            Ver un informe de ejemplo
          </Link>
          <span className="marketing-cta-note">
            Gratuito, sin acceso a la tienda, análisis en tu navegador.
          </span>
        </div>

        <section aria-labelledby="guide-others">
          <h2 id="guide-others">Otras guías</h2>
          <ul>
            {otherGuides.map((entry) => (
              <li key={entry.slug}>
                <Link className="foot-link" href={`/es/guides/${entry.slug}`}>
                  {entry.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>

      <footer className="foot">
        <Link className="foot-link" href="/">
          Inicio
        </Link>
        {" · "}
        <Link className="foot-link" href="/es/guides">
          Guías
        </Link>
        {" · "}
        <Link className="foot-link" href="/es/precios-commerce-guardian">
          Precios
        </Link>
        {" · "}
        <Link className="foot-link" href="/es/commerce-guardian">
          Commerce Guardian
        </Link>
      </footer>
    </main>
  );
}
