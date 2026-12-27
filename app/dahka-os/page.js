import Link from "next/link";

// Page interne, sur le modèle de /organigramme : DAHKA OS est le socle
// d'agrégation d'état des services DAHKA, pas un produit vendable. Elle
// reste hors index et hors sitemap ; l'espace de travail exécutable est
// /apps/dahka-os (action controlTower de lib/apps/dahka-os.js).
export const metadata = {
  title: "DAHKA OS — socle interne DAHKA",
  description:
    "Socle interne d'agrégation d'état des services DAHKA : score de disponibilité, readiness et prochaine action, calculés depuis des signaux fournis manuellement.",
  robots: { index: false, follow: false },
};

const READINESS = [
  {
    code: "operational",
    note: "Parc entièrement sain : aucun service dégradé ou indisponible, aucun incident ouvert, disponibilité d'au moins 99 % partout et score d'au moins 90.",
  },
  {
    code: "watch",
    note: "Score d'au moins 70 sans remplir toutes les conditions ci-dessus : les bloqueurs listent chaque cause.",
  },
  {
    code: "critical",
    note: "Score sous 70 : rétablir d'abord les services indisponibles, dans l'ordre de la prochaine action calculée.",
  },
];

export default function DahkaOsPage() {
  return (
    <main id="contenu" tabIndex={-1} className="shell org">
      <header className="top">
        <Link className="brand" href="/">
          DAHKA + AI
        </Link>
        <span className="pill">Interne</span>
      </header>

      <section className="hero">
        <p className="eyebrow">SOCLE INTERNE</p>
        <h1>DAHKA OS</h1>
        <p className="muted">
          Agrégation déterministe de l&apos;état des services DAHKA : score de
          disponibilité, readiness, bloqueurs et prochaine action. Les signaux
          sont fournis manuellement, rien n&apos;est sondé en direct et aucune
          donnée n&apos;est persistée. Ce n&apos;est pas un produit vendable :
          c&apos;est la brique readiness partagée par la tour de contrôle
          NEXUS.
        </p>
        <p>
          <Link href="/apps/dahka-os">Ouvrir l&apos;espace de travail</Link>
          {" · "}
          <Link href="/organigramme">Organigramme</Link>
        </p>
      </section>

      <section className="org-chart" aria-label="Niveaux de readiness">
        {READINESS.map((level) => (
          <article className="org-node" key={level.code}>
            <span className="org-code">{level.code}</span>
            <p className="org-note">{level.note}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
