import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { devopsCopy, normalizeDevopsLocale } from "../../lib/devops/copy.js";
import DevopsConsole from "./devops-console.js";
import styles from "./devops-center.module.css";

// Internal operations dashboard: private by design, never advertised in the
// sitemap and never indexed.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "DEVOPS CENTER — CI, dépôts et déploiements | DAHKA",
  description:
    "Tour de contrôle DevOps en lecture seule : état réel de la CI GitHub par dépôt, demandes de tirage en attente, dernier commit et blocages avec leur propriétaire.",
  robots: { index: false, follow: false },
};

const NAV_SECTIONS = ["overview", "repositories", "blockers", "limits"];

export default async function Page() {
  const store = await cookies();
  const locale = normalizeDevopsLocale(normalizeLocale(store.get(LOCALE_COOKIE)?.value));
  const copy = devopsCopy(locale);
  const dir = getLocaleDirection(locale);

  return (
    <div className={styles.page} lang={locale === "dz" ? "ar-DZ" : locale} dir={dir}>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <div>
            <p className={styles.brandMark}>DAHKA ONE UNIVERSE</p>
            <p className={styles.brandTitle}>{copy.title}</p>
          </div>
          <nav aria-label={copy.navLabel}>
            <div className={styles.nav}>
              {NAV_SECTIONS.map((section) => (
                <a href={`#${section}`} key={section}>
                  {copy.nav[section]}
                </a>
              ))}
              <Link href="/nexus-control-tower">{copy.backToTower}</Link>
            </div>
          </nav>
          <p className={styles.sidebarFoot}>{copy.eyebrow}</p>
        </aside>

        <main className={styles.main} id="contenu">
          <header className={styles.head}>
            <div>
              <p className={styles.eyebrow}>{copy.eyebrow}</p>
              <h1 className={styles.title}>{copy.title}</h1>
              <p className={styles.lead}>{copy.lead}</p>
            </div>
            <div className={styles.actions}>
              <Link className={styles.buttonQuiet} href="/nexus-control-tower">
                {copy.backToTower}
              </Link>
            </div>
          </header>

          <DevopsConsole copy={copy} />
        </main>
      </div>
    </div>
  );
}
