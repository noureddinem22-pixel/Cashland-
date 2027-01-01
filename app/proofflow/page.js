import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import {
  buildProofFlowExample,
  getCashApps,
  getProofFlowCopy,
} from "../../lib/cash-apps.js";
import LocaleSwitcher from "../locale-switcher.js";
import CashAppsLinks from "../cash-apps-links.js";
import FunnelTracker, { FunnelLink } from "../funnel-tracker.js";
import PricingFooterLink from "../pricing-footer-link.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const copy = getProofFlowCopy(locale);
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: "/proofflow" },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url: "/proofflow",
      siteName: "DAHKA IA",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: copy.metaTitle,
      description: copy.metaDescription,
    },
  };
}

export default async function ProofFlowPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const copy = getProofFlowCopy(locale);
  const { quoteCta } = getCashApps(locale);
  const example = buildProofFlowExample();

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
          <Link className="plan-cta secondary" href="/apps">
            {messages.marketing?.nav?.apps || "Applications"}
          </Link>
        </div>
      </header>

      <FunnelTracker event="proofflow_view" />

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.lead}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event="proofflow_quote_click"
            className="plan-cta"
            href="/services#devis"
          >
            {quoteCta}
          </FunnelLink>
          <Link className="plan-cta secondary" href="/apps/proofflow">
            {copy.tryCta}
          </Link>
        </div>

        <section className="mn-panel" aria-labelledby="pf-example">
          <h2 id="pf-example">{copy.exampleTitle}</h2>
          <p>{copy.exampleLead}</p>
          <p>
            <strong>
              {copy.completeness} : {example.incomplete.completenessPercent} %
            </strong>{" "}
            · {copy.gateBlocked} · {copy.missing} :{" "}
            {example.incomplete.missing.map((proof) => copy.proofLabels[proof] || proof).join(", ")}
          </p>
          <p>{copy.completeLead}</p>
          <p>
            <strong>
              {copy.completeness} : {example.complete.completenessPercent} %
            </strong>{" "}
            · {copy.gatePass}
          </p>
        </section>

        <section className="mn-panel" aria-labelledby="pf-try">
          <h2 id="pf-try">{copy.tryTitle}</h2>
          <p>{copy.tryBody}</p>
          <div className="marketing-cta-row">
            <Link className="plan-cta secondary" href="/apps/proofflow">
              {copy.tryCta}
            </Link>
          </div>
        </section>

        <section className="mn-panel" aria-labelledby="pf-offer">
          <h2 id="pf-offer">{copy.offerTitle}</h2>
          <p>{copy.offer}</p>
          <div className="marketing-cta-row">
            <FunnelLink
              event="proofflow_quote_click"
              className="plan-cta"
              href="/services#devis"
            >
              {quoteCta}
            </FunnelLink>
          </div>
        </section>

        <section className="mn-panel" aria-labelledby="pf-limits">
          <h2 id="pf-limits">{copy.limitsTitle}</h2>
          <p className="muted">{copy.limits}</p>
        </section>

        <CashAppsLinks locale={locale} currentId="proofflow" />
      </article>

      <footer className="foot">
        <Link className="foot-link" href="/">
          {messages.brand}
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
