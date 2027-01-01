import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getEnterpriseTools } from "../../lib/enterprise-tools.js";
import LocaleSwitcher from "../locale-switcher.js";
import FunnelTracker, { FunnelLink } from "../funnel-tracker.js";
import PricingFooterLink from "../pricing-footer-link.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const { ui } = getEnterpriseTools(locale);
  return {
    title: ui.metaTitle,
    description: ui.metaDescription,
    alternates: { canonical: "/entreprises" },
    robots: { index: true, follow: true },
    openGraph: {
      title: ui.metaTitle,
      description: ui.metaDescription,
      url: "/entreprises",
      siteName: "DAHKA IA",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: ui.metaTitle,
      description: ui.metaDescription,
    },
  };
}

export default async function EntreprisesPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const { ui, categories, apis } = getEnterpriseTools(locale);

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

      <FunnelTracker event="entreprises_view" />

      <article className="marketing-body">
        <p className="eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p className="marketing-lead">{ui.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="entreprises_quote_click"
            className="plan-cta"
            href="/services#devis"
          >
            {ui.quoteCta}
          </FunnelLink>
        </div>

        {categories.map((category) => (
          <section
            key={category.id}
            className="mn-panel"
            aria-labelledby={`ent-${category.id}`}
          >
            <h2 id={`ent-${category.id}`}>{category.title}</h2>
            <ul>
              {category.tools.map((tool) => (
                <li key={tool.href}>
                  <FunnelLink event="entreprises_tool_click" href={tool.href}>
                    {tool.name}
                  </FunnelLink>{" "}
                  — {tool.status}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="mn-panel" aria-labelledby="ent-api">
          <h2 id="ent-api">{ui.apiTitle}</h2>
          <p>{ui.apiLead}</p>
          <ul>
            {apis.map((api) => (
              <li key={api.path}>
                <code>{api.path}</code> · {api.methods} · {api.auth} ·{" "}
                {api.limit} — {api.purpose}
              </li>
            ))}
          </ul>
          <h3>{ui.apiExampleTitle}</h3>
          <pre dir="ltr">
            <code>{ui.apiExample}</code>
          </pre>
        </section>

        <section className="mn-panel" aria-labelledby="ent-limits">
          <h2 id="ent-limits">{ui.limitsTitle}</h2>
          <p className="muted">{ui.limits}</p>
          <div className="marketing-cta-row">
            <FunnelLink
              event="entreprises_quote_click"
              className="plan-cta"
              href="/services#devis"
            >
              {ui.quoteCta}
            </FunnelLink>
          </div>
        </section>
      </article>

      <footer className="foot">
        <Link className="foot-link" href="/">
          {messages.brand}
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
        <Link className="foot-link" href="/services">
          Services
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
