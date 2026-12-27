import Link from "next/link";
import { cookies } from "next/headers";
import LocaleSwitcher from "./locale-switcher.js";
import MarketingCta from "./marketing-cta.js";
import MarketingTracker from "./marketing-tracker.js";
import { LOCALE_COOKIE, normalizeLocale } from "../lib/i18n/locales.js";
import { getMessages } from "../lib/i18n/messages.js";
import { getMarketingPage, MARKETING_PAGES } from "../lib/marketing/pages.js";
import {
  buildMarketingJsonLd,
  serializeJsonLd,
} from "../lib/marketing/structured-data.js";
import { getSiteUrl } from "../lib/site.js";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function marketingMetadata(pageKey) {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const page = getMarketingPage(messages, pageKey);
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical: `/${page.slug}` },
    robots: { index: true, follow: true },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url: `/${page.slug}`,
      siteName: "DAHKA IA",
      type: "article",
    },
  };
}

export default async function MarketingPage({ pageKey }) {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const page = getMarketingPage(messages, pageKey);
  const siteUrl = getSiteUrl();
  const jsonLd = buildMarketingJsonLd({ page, locale, siteUrl });
  const otherPages = MARKETING_PAGES.filter((entry) => entry.key !== pageKey);

  return (
    <main id="contenu" tabIndex={-1} className="shell marketing">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <header className="top">
        <Link className="brand" href="/">
          {messages.brand}
        </Link>
        <div className="top-actions">
          <LocaleSwitcher />
          <Link className="plan-cta secondary" href="/pricing">
            {messages.marketing.nav.pricing}
          </Link>
        </div>
      </header>

      <MarketingTracker page={page.slug} locale={locale} />

      <article className="marketing-body">
        <p className="eyebrow">{page.eyebrow}</p>
        <h1>{page.title}</h1>
        <p className="marketing-lead">{page.intro}</p>
        {page.notice ? <p className="notice">{page.notice}</p> : null}

        <div className="marketing-cta-row">
          <MarketingCta
            href={page.ctaHref}
            label={page.ctaLabel}
            source={`landing:${page.slug}`}
          />
          <Link className="plan-cta secondary" href="/">
            {messages.marketing.nav.tryFree}
          </Link>
          <span className="marketing-cta-note">{page.ctaNote}</span>
        </div>

        <ul className="marketing-highlights">
          {page.highlights.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        {page.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
          </section>
        ))}

        <section className="faq" aria-labelledby="marketing-faq">
          <h2 id="marketing-faq">{messages.marketing.faqTitle}</h2>
          {page.faq.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </section>

        <div className="marketing-cta-row">
          <MarketingCta
            href={page.ctaHref}
            label={page.ctaLabel}
            source={`landing:${page.slug}:bottom`}
          />
          <Link className="plan-cta secondary" href="/">
            {messages.marketing.nav.home}
          </Link>
        </div>
      </article>

      <footer className="foot">
        <span>{messages.marketing.nav.guides}: </span>
        {otherPages.map((entry) => (
          <span key={entry.slug}>
            <Link className="foot-link" href={`/${entry.slug}`}>
              {messages.marketing.pages[entry.key].navLabel}
            </Link>
            {" · "}
          </span>
        ))}
        <Link className="foot-link" href="/pricing">
          {messages.marketing.nav.pricing}
        </Link>
        {" · "}
        <Link className="foot-link" href="/services">
          {messages.footer.services}
        </Link>
        {" · "}
        <Link className="foot-link" href="/apps">
          {messages.footer.apps}
        </Link>
        {" · "}
        <Link className="foot-link" href="/transparence-affiliation">
          {messages.footer.affiliate}
        </Link>
      </footer>
    </main>
  );
}
