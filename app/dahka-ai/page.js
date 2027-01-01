import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { DAHKA_AI_PATH, getDahkaAiCopy } from "../../lib/dahka-ai.js";
import LocaleSwitcher from "../locale-switcher.js";
import FunnelTracker, { FunnelLink } from "../funnel-tracker.js";
import AssistantClient from "./assistant-client.js";
import PricingFooterLink from "../pricing-footer-link.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const copy = getDahkaAiCopy(locale);
  const ogLocale =
    locale === "en" ? "en_US" : locale === "ar" || locale === "dz" ? "ar_DZ" : "fr_FR";
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: DAHKA_AI_PATH },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: DAHKA_AI_PATH,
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

export default async function DahkaAiPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getDahkaAiCopy(locale);

  return (
    <main id="contenu" tabIndex={-1}
      className="shell marketing"
      lang={locale === "dz" ? "ar-DZ" : locale}
      dir={getLocaleDirection(locale)}
    >
      <header className="top">
        <Link className="brand" href="/">
          {messages.brand}
        </Link>
        <div className="top-actions">
          <LocaleSwitcher />
          <Link className="plan-cta secondary" href="/dahka-one-universe">
            DAHKA ONE UNIVERSE
          </Link>
        </div>
      </header>

      <FunnelTracker event="dahka_ai_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="dahka_ai_test_click"
            className="plan-cta"
            href="/commerce-guardian"
          >
            {copy.ctaTest}
          </FunnelLink>
          <Link className="plan-cta secondary" href="/dahka-one-universe">
            {copy.ctaUniverse}
          </Link>
        </div>

        <AssistantClient copy={copy} locale={locale} />

        <section className="mn-panel" aria-labelledby="dahka-ai-honest">
          <h2 id="dahka-ai-honest">{copy.honestTitle}</h2>
          <p>{copy.honestBody}</p>
        </section>
      </article>

      <footer className="foot">
        <span>{copy.footerNote}</span>
        {" · "}
        <Link className="foot-link" href="/">
          {copy.backHome}
        </Link>
        {" · "}
        <Link className="foot-link" href="/dahka-one-universe">
          DAHKA ONE UNIVERSE
        </Link>
        {" · "}
        <Link className="foot-link" href="/commerce-guardian">
          Commerce Guardian
        </Link>
        {" · "}
        <Link className="foot-link" href="/generer-fonds">
          Générer des fonds
        </Link>
        {" · "}
        <Link className="foot-link" href="/services">
          {copy.backServices}
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
