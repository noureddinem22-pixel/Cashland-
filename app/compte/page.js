import Link from "next/link";
import AccountConsole from "../account-console.js";

// Private surface: never indexed, never in the sitemap. It is also disallowed
// in robots.txt, and the API it calls answers no-store.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mon compte — DAHKA OS",
  description: "Connexion, clés d'API et sièges de votre compte DAHKA OS.",
  alternates: { canonical: "/compte" },
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <main id="contenu" tabIndex={-1} className="shell marketing" lang="fr">
      <nav aria-label="Fil d'Ariane" className="breadcrumb">
        <Link href="/">Accueil</Link> <span aria-hidden="true">›</span> <span>Mon compte</span>
      </nav>
      <h1>Mon compte DAHKA OS</h1>
      <p>
        Un compte nommé remplace le cookie anonyme : il porte vos clés d&apos;API, vos
        sièges et, plus tard, votre offre. Aucun mot de passe n&apos;est stocké en
        clair et aucune clé ne peut être relue après sa création.
      </p>
      <AccountConsole />
      <p className="account-hint">
        Pas encore de compte ? La création est immédiate. Mot de passe perdu : la
        réinitialisation par e-mail n&apos;est pas encore ouverte, écrivez au support.
      </p>
    </main>
  );
}
