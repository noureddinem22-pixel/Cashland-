import Link from "next/link";
import { cookies } from "next/headers";
import LocaleSwitcher from "../locale-switcher.js";
import { LOCALE_COOKIE, normalizeLocale } from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getLegalConfig } from "../../lib/legal/config.js";
import { buildWebPageJsonLd } from "../../lib/seo/page-jsonld.js";
import { serializeJsonLd } from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  return {
    title: `${messages.affiliate.title} — DAHKA IA`,
    description: messages.affiliate.intro,
    alternates: { canonical: "/transparence-affiliation" },
    robots: { index: true, follow: true },
  };
}

export default async function AffiliateDisclosurePage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const affiliate = messages.affiliate;
  const legal = getLegalConfig();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildWebPageJsonLd({
              path: "/transparence-affiliation",
              name: messages.affiliate.title,
              description: messages.affiliate.intro,
              locale,
              siteUrl: getSiteUrl(),
              type: "WebPage",
            }),
          ),
        }}
      />
      <main id="contenu" tabIndex={-1} className="shell legal">
        <header className="top">
          <Link className="brand" href="/">
            {messages.brand}
          </Link>
          <div className="top-actions">
            <LocaleSwitcher />
            <span className="pill">{affiliate.eyebrow}</span>
          </div>
        </header>

        <article className="legal-body">
          <h1>{affiliate.title}</h1>
          <p className="updated">{affiliate.updatedAt}</p>
          <p>{affiliate.intro}</p>
          {affiliate.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              <p>{section.body}</p>
              {section.heading.endsWith("Contact") ||
              section.heading.endsWith("5. Contact")
                ? legal.configured && (
                    <p>
                      <a href={`mailto:${legal.email}`}>{legal.email}</a>
                    </p>
                  )
                : null}
            </section>
          ))}
          <p>
            <Link href="/">{affiliate.back}</Link>
          </p>
        </article>
      </main>
    </>
  );
}
