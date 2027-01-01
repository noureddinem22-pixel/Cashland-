import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getToolsCopy } from "../../lib/tools/copy.js";
import { listTools } from "../../lib/tools/registry.js";
import {
  buildToolsJsonLd,
  serializeJsonLd,
} from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";
import LocaleSwitcher from "../locale-switcher.js";
import MarketingTracker from "../marketing-tracker.js";
import PricingFooterLink from "../pricing-footer-link.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const copy = getToolsCopy(locale);
  const ogLocale =
    locale === "en"
      ? "en_US"
      : locale === "ar"
        ? "ar_SA"
        : locale === "dz"
          ? "ar_DZ"
          : "fr_FR";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: "/outils" },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: "/outils",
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

export default async function ToolsPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getToolsCopy(locale);
  const tools = listTools(locale);
  const jsonLd = buildToolsJsonLd({ siteUrl: getSiteUrl(), locale });

  return (
    <main id="contenu" tabIndex={-1}
      className="shell marketing"
      lang={locale === "dz" ? "ar-DZ" : locale}
      dir={getLocaleDirection(locale)}
    >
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
          <Link className="plan-cta secondary" href="/apps">
            {messages.footer.apps}
          </Link>
        </div>
      </header>

      <MarketingTracker page="outils" locale={locale} />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>

        <section className="tools-grid" aria-label={copy.title}>
          {tools.map((tool) => (
            <article className="tool-card" key={tool.slug}>
              <div className="tool-card-top">
                <span className="tool-category">
                  {copy.categories[tool.category]}
                </span>
                <span className="tool-badges">
                  <span className="tool-badge">{copy.badgeFree}</span>
                  <span className="tool-badge alt">{copy.badgeLocal}</span>
                </span>
              </div>
              <h2>{tool.name}</h2>
              <p className="tool-subtitle">{tool.title}</p>
              <p className="muted">{tool.lead}</p>
              <Link
                className="plan-cta"
                href={tool.path}
                data-tool={tool.slug}
              >
                {copy.cardCta}
              </Link>
            </article>
          ))}
        </section>

        <section className="tool-notes">
          <h2>{copy.privacyTitle}</h2>
          <p className="muted">{copy.privacy}</p>
          <h2>{copy.disclaimerTitle}</h2>
          <p className="muted">{copy.disclaimer}</p>
        </section>

        <div className="marketing-cta-row">
          <Link className="plan-cta secondary" href="/services#devis">
            {copy.backServices}
          </Link>
          <Link className="plan-cta secondary" href="/apps">
            {copy.backApps}
          </Link>
        </div>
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
        <Link className="foot-link" href="/apps">
          {copy.backApps}
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
