import Link from "next/link";
import PricingFooterLink from "../pricing-footer-link.js";

export const metadata = {
  title: "Organigramme TB — DAHKA",
  description:
    "Organigramme de la direction DAHKA et de la tour de contrôle NEXUS.",
  robots: { index: false, follow: false },
};

const BRANCHES = [
  {
    code: "IAM",
    name: "Identité et autorisations",
    accent: "#7fb0ff",
    scope: null,
  },
  {
    code: "DEV",
    name: "Plateforme d’ingénierie",
    accent: "#72b8e8",
    scope: "12 applications indépendantes",
  },
  {
    code: "OPS",
    name: "Infrastructure et SRE",
    accent: "#6fd3c7",
    scope: "Cloudflare / Vercel / Railway",
  },
  {
    code: "SEC",
    name: "Centre de sécurité",
    accent: "#f08a7a",
    scope: "Audits et conformité",
  },
  {
    code: "AI",
    name: "BOALEM AI / Plateforme d’IA",
    accent: "#b79bff",
    scope: null,
  },
  {
    code: "DATA",
    name: "Plateforme de données",
    accent: "#8fd18a",
    scope: "SQLite / Supabase / Neon",
  },
  {
    code: "BIZ",
    name: "Commerce et monétisation",
    accent: "#e8c782",
    scope: "Shopify / Stripe / Clients",
  },
];

export default function OrganigrammePage() {
  return (
    <main id="contenu" tabIndex={-1} className="shell org">
      <header className="top">
        <Link className="brand" href="/">
          DAHKA + AI
        </Link>
        <span className="pill">Interne</span>
      </header>

      <section className="hero">
        <p className="eyebrow">GOUVERNANCE</p>
        <h1>Organigramme TB</h1>
        <p className="muted">
          Direction DAHKA : une tour de contrôle technique et sept pôles
          opérationnels.
        </p>
      </section>

      <section
        className="org-chart"
        aria-label="Organigramme TB de la direction DAHKA"
      >
        <div className="org-tier">
          <article className="org-node org-node--ceo">
            <span className="org-code">Direction</span>
            <h2>DAHKA</h2>
            <p className="org-note">Direction générale</p>
          </article>
        </div>

        <div className="org-link" aria-hidden="true" />

        <div className="org-tier">
          <article className="org-node org-node--cto">
            <span className="org-code">CTO</span>
            <h2>NEXUS CONTROL TOWER</h2>
            <p className="org-note">Pilotage technique</p>
          </article>
        </div>

        <div className="org-link" aria-hidden="true" />

        <div className="org-branches">
          {BRANCHES.map((branch) => (
            <div className="org-branch" key={branch.code}>
              <span className="org-drop" aria-hidden="true" />
              <article
                className="org-node org-node--branch"
                style={{ "--accent": branch.accent }}
              >
                <span className="org-code">{branch.code}</span>
                <h3>{branch.name}</h3>
              </article>
              {branch.scope && (
                <>
                  <span
                    className="org-drop org-drop--short"
                    aria-hidden="true"
                  />
                  <p className="org-leaf">{branch.scope}</p>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      <footer className="foot org-foot">
        <span>1 direction · 1 tour de contrôle · 7 pôles</span>
        <Link className="foot-link" href="/">
          Retour à l’accueil
        </Link>
        {" · "}
        <PricingFooterLink />
      </footer>
    </main>
  );
}
