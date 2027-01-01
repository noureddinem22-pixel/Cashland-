import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getCalcCopy, getCalcName } from "../../lib/calc/copy.js";
import { buildCalcJsonLd } from "../../lib/calc/jsonld.js";
import { serializeJsonLd } from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";
import LocaleSwitcher from "../locale-switcher.js";
import MarketingTracker from "../marketing-tracker.js";
import CalculatorClient from "./calculator-client.js";

const OG_LOCALE = { fr: "fr_FR", en: "en_US", ar: "ar_SA", dz: "ar_DZ" };

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function calcMetadata({ toolId, path }) {
  const locale = await currentLocale();
  const copy = getCalcCopy(toolId, locale);
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: path },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: path,
      siteName: "DAHKA IA",
      locale: OG_LOCALE[locale] || OG_LOCALE.fr,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: copy.metaTitle,
      description: copy.metaDescription,
    },
  };
}

export async function CalcPage({ toolId, path }) {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getCalcCopy(toolId, locale);
  const name = getCalcName(toolId);
  const jsonLd = buildCalcJsonLd({ toolId, path, name, siteUrl: getSiteUrl(), locale });

  return (
    <main
      id="contenu"
      tabIndex={-1}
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

      <MarketingTracker page={toolId} locale={locale} />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>

        <CalculatorClient specId={toolId} copy={copy} locale={locale} />

        <section className="vt-faq" aria-labelledby="calc-faq-title">
          <h2 id="calc-faq-title">{copy.faqTitle}</h2>
          {copy.faq.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </section>

        <div className="marketing-cta-row">
          <Link className="plan-cta" href="/pricing#pro">
            {copy.pricing}
          </Link>
          <Link className="plan-cta secondary" href="/outils">
            {copy.tools}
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
        <Link className="foot-link" href="/outils">
          {copy.tools}
        </Link>
        {" · "}
        <Link className="foot-link" href="/services">
          {messages.footer.services}
        </Link>
      </footer>
    </main>
  );
}
