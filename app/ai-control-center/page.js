import Link from "next/link";
import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  getLocaleDirection,
  normalizeLocale,
} from "../../lib/i18n/locales.js";
import { aiCopy, normalizeAiLocale } from "../../lib/ai/copy.js";
import { isAiControlEnabled } from "../../lib/ai/auth.js";
import AiConsole from "./ai-console.js";
import styles from "./ai-control-center.module.css";

// Internal operations console: private panel, never indexed, never in the sitemap.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "AI CONTROL CENTER — fournisseurs, agents et orchestration | DAHKA",
  description:
    "Centre de contrôle multi-IA : catalogue des fournisseurs, état réel des connexions, rôles d'agents, coûts et latences mesurés. Aucune connexion n'est déclarée sans test.",
  robots: { index: false, follow: false },
};

const NAV_SECTIONS = ["providers", "agents", "orchestrator", "security", "limits"];

export default async function Page() {
  const store = await cookies();
  const locale = normalizeAiLocale(normalizeLocale(store.get(LOCALE_COOKIE)?.value));
  const copy = aiCopy(locale);
  const dir = getLocaleDirection(locale);

  return (
    <div className={styles.page} dir={dir} lang={locale === "dz" ? "ar-DZ" : locale}>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <div>
            <p className={styles.brandMark}>DAHKA ONE UNIVERSE</p>
            <p className={styles.brandTitle}>{copy.title}</p>
          </div>
          <nav aria-label={copy.navLabel}>
            <div className={styles.nav}>
              {NAV_SECTIONS.map((section) => (
                <a href={`#ai-${section}`} key={section}>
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

          <AiConsole copy={copy} enabled={isAiControlEnabled(process.env)} />
        </main>
      </div>
    </div>
  );
}
