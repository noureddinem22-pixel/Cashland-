import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../lib/i18n/locales.js";
import { getMessages } from "../lib/i18n/messages.js";
import {
  buildUniverseExample,
  getUniverseApp,
  getUniverseIndex,
} from "../lib/universe-apps.js";
import LocaleSwitcher from "./locale-switcher.js";
import CashAppsLinks from "./cash-apps-links.js";
import FunnelTracker, { FunnelLink } from "./funnel-tracker.js";
import PricingFooterLink from "./pricing-footer-link.js";

const EVENT_PREFIX = {
  "boalem-ai": "boalem",
  "dzirigpt-infinity": "dzirigpt",
  "aura-automation-hub": "aura",
  "dahka-fin-log": "finlog",
  innovatepro: "innovatepro",
  projectflow: "projectflow",
  dreaming: "dreaming",
  "nexus-control-tower": "control_tower",
};

export async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function universeMetadata(id) {
  const locale = await currentLocale();
  const app = getUniverseApp(id, locale);
  const title = `${app.name} — ${app.title} | DAHKA`;
  return {
    title,
    description: app.metaDescription,
    alternates: { canonical: app.href },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description: app.metaDescription,
      url: app.href,
      siteName: "DAHKA IA",
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description: app.metaDescription },
  };
}

function Shell({ locale, messages, children }) {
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
      {children}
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
        <Link className="foot-link" href="/dahka-ai">
          DAHKA AI
        </Link>
        {" · "}
        <Link className="foot-link" href="/trust-passport">
          DAHKA Trust Passport
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}

// Page publique honnête d'une application DAHKA ONE UNIVERSE, selon le
// pattern ProofFlow : exemple calculé par le moteur réel, CTA devis
// consenti mesuré, offre et limites écrites, aucun prix inventé.
export async function UniverseAppPage({ id, children }) {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const app = getUniverseApp(id, locale);
  const prefix = EVENT_PREFIX[id];
  const example = buildUniverseExample(id, locale);

  return (
    <Shell locale={locale} messages={messages}>
      <FunnelTracker event={`${prefix}_view`} />
      <article className="marketing-body">
        <p className="eyebrow">DAHKA · {app.name}</p>
        <h1>{app.title}</h1>
        <p className="marketing-lead">{app.lead}</p>
        <p className="muted">{app.ui.status}</p>
        <div className="marketing-cta-row">
          <FunnelLink
            event={`${prefix}_quote_click`}
            className="plan-cta"
            href="/services#devis"
          >
            {app.ui.quoteCta}
          </FunnelLink>
          <Link className="plan-cta secondary" href={app.workspace}>
            {app.ui.tryCta}
          </Link>
        </div>

        <section className="mn-panel" aria-labelledby="ua-example">
          <h2 id="ua-example">{app.ui.exampleTitle}</h2>
          <ul>
            {example.map(([label, value]) => (
              <li key={label}>
                <strong>{label}</strong> : {value}
              </li>
            ))}
          </ul>
        </section>

        {children}

        <section className="mn-panel" aria-labelledby="ua-try">
          <h2 id="ua-try">{app.ui.tryTitle}</h2>
          <p>{app.ui.tryBody}</p>
          <div className="marketing-cta-row">
            <Link className="plan-cta secondary" href={app.workspace}>
              {app.ui.tryCta}
            </Link>
          </div>
        </section>

        <section className="mn-panel" aria-labelledby="ua-offer">
          <h2 id="ua-offer">{app.ui.offerTitle}</h2>
          <p>{app.ui.offer}</p>
          <div className="marketing-cta-row">
            <FunnelLink
              event={`${prefix}_quote_click`}
              className="plan-cta"
              href="/services#devis"
            >
              {app.ui.quoteCta}
            </FunnelLink>
          </div>
        </section>

        <section className="mn-panel" aria-labelledby="ua-limits">
          <h2 id="ua-limits">{app.ui.limitsTitle}</h2>
          <p className="muted">{app.limits}</p>
        </section>

        <CashAppsLinks locale={locale} currentId={id} />
      </article>
    </Shell>
  );
}

export async function universeIndexMetadata() {
  const locale = await currentLocale();
  const { ui } = getUniverseIndex(locale);
  return {
    title: ui.indexMetaTitle,
    description: ui.indexMetaDescription,
    alternates: { canonical: "/dahka-one-universe" },
    robots: { index: true, follow: true },
    openGraph: {
      title: ui.indexMetaTitle,
      description: ui.indexMetaDescription,
      url: "/dahka-one-universe",
      siteName: "DAHKA IA",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: ui.indexMetaTitle,
      description: ui.indexMetaDescription,
    },
  };
}

export async function UniverseIndexPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const { ui, apps } = getUniverseIndex(locale);

  return (
    <Shell locale={locale} messages={messages}>
      <FunnelTracker event="universe_view" />
      <article className="marketing-body">
        <p className="eyebrow">DAHKA ONE UNIVERSE</p>
        <h1>{ui.indexTitle}</h1>
        <p className="marketing-lead">{ui.indexLead}</p>
        <div className="marketing-cta-row">
          <Link className="plan-cta" href="/dahka-ai">
            DAHKA AI
          </Link>
        </div>
        {apps.map((app) => (
          <section className="mn-panel" key={app.id} aria-label={app.name}>
            <h2>{app.name}</h2>
            <p>{app.description}</p>
            <p className="muted">
              <strong>{app.status}</strong> · {app.price}
            </p>
            <div className="marketing-cta-row">
              <FunnelLink
                event="universe_app_click"
                className="plan-cta secondary"
                href={app.href}
              >
                {app.name}
              </FunnelLink>
            </div>
          </section>
        ))}
      </article>
    </Shell>
  );
}
