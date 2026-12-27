import Link from "next/link";
import { notFound } from "next/navigation";
import {
  GUIDE_ARTICLES_EN,
  GUIDE_SLUGS_EN,
  getGuideArticleEn,
} from "../../../../lib/guides/articles-en.js";
import { getGuideEsSlugForFr } from "../../../../lib/guides/articles-es.js";
import { serializeJsonLd } from "../../../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../../../lib/site.js";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDE_SLUGS_EN.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = getGuideArticleEn(slug);
  if (!article) return {};
  return {
    title: article.metaTitle,
    description: article.metaDescription,
    keywords: article.keywords,
    alternates: {
      canonical: `/en/guides/${article.slug}`,
      languages: {
        fr: `/guides/${article.frSlug}`,
        en: `/en/guides/${article.slug}`,
        es: `/es/guides/${getGuideEsSlugForFr(article.frSlug)}`,
        "x-default": `/guides/${article.frSlug}`,
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: article.metaTitle,
      description: article.metaDescription,
      url: `/en/guides/${article.slug}`,
      siteName: "DAHKA IA",
      locale: "en_GB",
      type: "article",
    },
    twitter: {
      card: "summary",
      title: article.metaTitle,
      description: article.metaDescription,
    },
  };
}

export default async function GuideArticlePageEn({ params }) {
  const { slug } = await params;
  const article = getGuideArticleEn(slug);
  if (!article) notFound();
  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.metaDescription,
    inLanguage: "en-GB",
    url: `${siteUrl}/en/guides/${article.slug}`,
    author: { "@type": "Organization", name: "DAHKA IA", url: siteUrl },
    publisher: { "@type": "Organization", name: "DAHKA IA", url: siteUrl },
  };
  const otherGuides = GUIDE_ARTICLES_EN.filter((entry) => entry.slug !== article.slug);

  return (
    <main id="contenu" tabIndex={-1} className="shell marketing" lang="en">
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
            Lire en français
          </Link>
          <Link className="plan-cta secondary" href="/en/guides">
            All guides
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
            See a sample report
          </Link>
          <span className="marketing-cta-note">
            Free, no store access, analysis in your browser.
          </span>
        </div>

        <section aria-labelledby="guide-others">
          <h2 id="guide-others">Other guides</h2>
          <ul>
            {otherGuides.map((entry) => (
              <li key={entry.slug}>
                <Link className="foot-link" href={`/en/guides/${entry.slug}`}>
                  {entry.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>

      <footer className="foot">
        <Link className="foot-link" href="/">
          Home
        </Link>
        {" · "}
        <Link className="foot-link" href="/en/guides">
          Guides
        </Link>
        {" · "}
        <Link className="foot-link" href="/tarifs-commerce-guardian">
          Pricing
        </Link>
        {" · "}
        <Link className="foot-link" href="/commerce-guardian">
          Commerce Guardian
        </Link>
      </footer>
    </main>
  );
}
