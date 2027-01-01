import Link from "next/link";
import { cookies } from "next/headers";
import LocaleSwitcher from "../../locale-switcher.js";
import { LOCALE_COOKIE, normalizeLocale } from "../../../lib/i18n/locales.js";
import { getMessages } from "../../../lib/i18n/messages.js";
import { getAppMessages } from "../../../lib/apps/messages.js";
import { listApps } from "../../../lib/apps/registry.js";
import { getAppStatus, summarizeStatuses } from "../../../lib/apps/status.js";
import { getAppRevenueModel } from "../../../lib/apps/revenue-model.js";
import { buildAppsJsonLd } from "../../../lib/apps/jsonld.js";
import { serializeJsonLd } from "../../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../../lib/site.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const t = getAppMessages(locale);
  return {
    title: t.metaTitle,
    description: t.metaDescription,
    alternates: { canonical: "/apps" },
    robots: { index: true, follow: true },
    openGraph: {
      title: t.metaTitle,
      description: t.metaDescription,
      url: "/apps",
      siteName: "DAHKA IA",
      type: "website",
    },
  };
}

export default async function Page() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const t = getAppMessages(locale);
  const apps = listApps();
  const counts = summarizeStatuses(apps.map((app) => app.slug));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildAppsJsonLd({ siteUrl: getSiteUrl(), locale })),
        }}
      />
      <main id="contenu" tabIndex={-1} className="shell apps">
        <header className="top">
          <Link className="brand" href="/">
            {messages.brand}
          </Link>
          <div className="top-actions">
            <LocaleSwitcher />
            <Link className="plan-cta secondary" href="/pricing">
              {t.pricing}
            </Link>
          </div>
        </header>

        <section className="hero">
          <p className="eyebrow">{t.title}</p>
          <h1>{t.title}</h1>
          <p className="marketing-lead">{t.intro}</p>
          <p className="apps-summary">
            {counts.ready} {t.status.ready} · {counts.degraded} {t.status.degraded} ·{" "}
            {counts.blocked} {t.status.blocked}
          </p>
        </section>

        <ul className="apps-grid">
          {apps.map((app) => {
            const status = getAppStatus(app.slug);
            const copy = t.apps[app.key];
            const revenue = getAppRevenueModel(app.slug);
            return (
              <li className="app-card" key={app.slug}>
                <p className="app-category">{t.categories[app.category]}</p>
                <h2>{copy.name}</h2>
                <p>{copy.tagline}</p>
                <p className="app-status" data-status={status.status}>
                  {t.statusLabel}: {t.status[status.status]}
                </p>
                <p className="app-channels">
                  {t.channelsLabel}:{" "}
                  {revenue.channels.map((channel) => t.channels[channel]).join(" · ")}
                </p>
                <Link className="plan-cta" href={`/apps/${app.slug}`}>
                  {t.open}
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="apps-revenue-note">{t.revenueNote}</p>

        <footer className="foot">
          <Link className="foot-link" href="/">
            {t.backHome}
          </Link>
          {" · "}
          <Link className="foot-link" href="/pricing">
            {t.pricing}
          </Link>
        </footer>
      </main>
    </>
  );
}
