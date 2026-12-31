import Link from "next/link";
import { notFound } from "next/navigation";
import {
  GUIDE_ARTICLES,
  GUIDE_SLUGS,
  getGuideArticle,
} from "../../../lib/guides/articles.js";
import { getGuideEnSlugForFr } from "../../../lib/guides/articles-en.js";
import { getGuideEsSlugForFr } from "../../../lib/guides/articles-es.js";
import { serializeJsonLd } from "../../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../../lib/site.js";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = getGuideArticle(slug);
  if (!article) return {};
  return {
    title: article.metaTitle,
    description: article.metaDescription,
    keywords: article.keywords,
    alternates: {
      canonical: `/guides/${article.slug}`,
      languages: {
        fr: `/guides/${article.slug}`,
        en: `/en/guides/${getGuideEnSlugForFr(article.slug)}`,
        es: `/es/guides/${getGuideEsSlugForFr(article.slug)}`,
        "x-default": `/guides/${article.slug}`,
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: article.metaTitle,
      description: article.metaDescription,
      url: `/guides/${article.slug}`,
      siteName: "DAHKA IA",
      locale: "fr_FR",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: article.metaTitle,
      description: article.metaDescription,
    },
  };
}

export default async function GuideArticlePage({ params }) {
  const { slug } = await params;
  const article = getGuideArticle(slug);
  if (!article) notFound();
  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.metaDescription,
    inLanguage: "fr-FR",
    url: `${siteUrl}/guides/${article.slug}`,
    author: { "@type": "Organization", name: "DAHKA IA", url: siteUrl },
    publisher: { "@type": "Organization", name: "DAHKA IA", url: siteUrl },
  };
  const otherGuides = GUIDE_ARTICLES.filter((entry) => entry.slug !== article.slug);

  return (
    <main id="contenu" tabIndex={-1} className="shell marketing" lang="fr">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <header className="top">
        <Link className="brand" href="/">
          DAHKA IA
        </Link>
        <div className="top-actions">
          <Link
            className="plan-cta secondary"
            href={`/en/guides/${getGuideEnSlugForFr(article.slug)}`}
            hrefLang="en"
          >
            Read in English
          </Link>
          <Link className="plan-cta secondary" href="/guides">
            Tous les guides
          </Link>
          <Link className="plan-cta secondary" href="/commerce-guardian">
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
          <Link className="plan-cta" href="/commerce-guardian">
            {article.ctaLabel}
          </Link>
          <Link className="plan-cta secondary" href="/commerce-guardian#exemple-rapport">
            Voir un exemple de rapport
          </Link>
          <span className="marketing-cta-note">
            Gratuit, sans accès boutique, analyse dans votre navigateur.
          </span>
        </div>

        <section aria-labelledby="guide-autres">
          <h2 id="guide-autres">Autres guides</h2>
          <ul>
            {otherGuides.map((entry) => (
              <li key={entry.slug}>
                <Link className="foot-link" href={`/guides/${entry.slug}`}>
                  {entry.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>

      <footer className="foot">
        <Link className="foot-link" href="/">
          Accueil
        </Link>
        {" · "}
        <Link className="foot-link" href="/guides">
          Guides
        </Link>
        {" · "}
        <Link className="foot-link" href="/commerce-guardian">
          Commerce Guardian
        </Link>
        {" · "}
        <Link className="foot-link" href="/services">
          Services
        </Link>
      </footer>
    </main>
  );
}
