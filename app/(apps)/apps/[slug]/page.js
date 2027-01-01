import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import LocaleSwitcher from "../../../locale-switcher.js";
import AppWorkspace from "../app-workspace.js";
import { LOCALE_COOKIE, normalizeLocale } from "../../../../lib/i18n/locales.js";
import { getMessages } from "../../../../lib/i18n/messages.js";
import { getAppMessages } from "../../../../lib/apps/messages.js";
import { getApp } from "../../../../lib/apps/registry.js";
import { getAppStatus } from "../../../../lib/apps/status.js";
import { getAppRevenueModel } from "../../../../lib/apps/revenue-model.js";
import { buildAppJsonLd } from "../../../../lib/apps/jsonld.js";
import { serializeJsonLd } from "../../../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../../../lib/site.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const app = getApp(slug);
  if (!app) return { title: "Application introuvable" };
  const locale = await currentLocale();
  const t = getAppMessages(locale);
  const copy = t.apps[app.key];
  return {
    title: `${copy.name} — ${t.metaTitle}`,
    description: copy.tagline,
    alternates: { canonical: `/apps/${slug}` },
    robots: { index: true, follow: true },
    openGraph: {
      title: copy.name,
      description: copy.tagline,
      url: `/apps/${slug}`,
      siteName: "DAHKA IA",
      type: "website",
    },
  };
}

export default async function Page({ params }) {
  const { slug } = await params;
  const app = getApp(slug);
  if (!app) notFound();

  const locale = await currentLocale();
  const messages = getMessages(locale);
  const t = getAppMessages(locale);
  const copy = t.apps[app.key];
  const status = getAppStatus(slug);
  const revenue = getAppRevenueModel(slug);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildAppJsonLd({ slug, siteUrl: getSiteUrl(), locale }),
          ),
        }}
      />
      <main id="contenu" tabIndex={-1} className="shell apps">
        <header className="top">
          <Link className="brand" href="/">
            {messages.brand}
          </Link>
          <div className="top-actions">
            <LocaleSwitcher />
            <Link className="plan-cta secondary" href="/apps">
              {t.title}
            </Link>
          </div>
        </header>

        <section className="hero">
          <p className="eyebrow">{t.categories[app.category]}</p>
          <h1>{copy.name}</h1>
          <p className="marketing-lead">{copy.tagline}</p>
          <p className="app-status" data-status={status.status}>
            {t.statusLabel}: {t.status[status.status]}
          </p>
          <p className="app-channels">
            {t.channelsLabel}:{" "}
            {revenue.channels.map((channel) => t.channels[channel]).join(" · ")}
          </p>
        </section>

        <section className="app-capability">
          <p>{copy.capability}</p>
          <p className="notice">{copy.note}</p>
        </section>

        <AppWorkspace app={app} copy={t} locale={locale} />

        <footer className="foot">
          <Link className="foot-link" href="/apps">
            {t.title}
          </Link>
          {" · "}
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
