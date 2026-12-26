import Link from "next/link";

// Page tarifs internationale Commerce Guardian (EUR).
// Prix limités à l'offre prouvée : diagnostic gratuit, pilote accompagné
// 149 € paiement unique sur devis écrit validé, surveillance 9/19/29 €/mois
// activée après le pilote. Aucun paiement n'est prélevé depuis cette page :
// l'encaissement n'est ouvert qu'après conformité tranchée (statut, TVA,
// CGV, mentions). Aucune conversion de devise inventée.

export const dynamic = "force-static";

export function generateMetadata() {
  return {
    title: "Tarifs Commerce Guardian en euros | Pricing in EUR — DAHKA",
    description:
      "Diagnostic catalogue gratuit, pilote accompagné 149 € en paiement unique sur devis, surveillance 9/19/29 €/mois après le pilote. Prix en euros, limites honnêtes, aucun prélèvement depuis cette page. Free catalogue check, €149 guided pilot, €9/19/29 monthly monitoring after the pilot.",
    alternates: { canonical: "/tarifs-commerce-guardian" },
    robots: { index: true, follow: true },
    openGraph: {
      title: "Tarifs Commerce Guardian en euros | Pricing in EUR",
      description:
        "Gratuit, pilote 149 €, surveillance 9/19/29 €/mois après le pilote. Free, €149 pilot, €9/19/29 monthly monitoring after the pilot.",
      url: "/tarifs-commerce-guardian",
      siteName: "DAHKA IA",
      locale: "fr_FR",
      type: "website",
    },
    twitter: {
      card: "summary",
      title: "Tarifs Commerce Guardian en euros | Pricing in EUR",
      description:
        "Gratuit, pilote 149 €, surveillance 9/19/29 €/mois après le pilote.",
    },
  };
}

const PLANS_FR = [
  {
    name: "Diagnostic gratuit",
    price: "0 €",
    body: "14 contrôles sur un export CSV de votre catalogue, score de santé et 3 corrections prioritaires. Analyse 100 % locale dans votre navigateur : aucun accès boutique, aucune donnée envoyée.",
  },
  {
    name: "Pilote accompagné — 149 € (paiement unique)",
    price: "149 €",
    body: "Analyse complète de votre catalogue, plan de correction priorisé et point de suivi après corrections. Sur devis écrit validé, sans prélèvement automatique et sans promesse de ventes : vous jugez sur le rapport.",
  },
  {
    name: "Surveillance — 9/19/29 €/mois après le pilote",
    price: "9/19/29 €/mois",
    body: "Contrôles réguliers de votre catalogue pour détecter les nouvelles erreurs après chaque import. Activée uniquement après le pilote, au palier adapté à la taille de votre catalogue.",
  },
];

const PLANS_EN = [
  {
    name: "Free diagnostic",
    price: "€0",
    body: "14 checks on a CSV export of your catalogue, a health score and the 3 priority fixes. 100% local analysis in your browser: no store access, no data sent anywhere.",
  },
  {
    name: "Guided pilot — €149 (one-off)",
    price: "€149",
    body: "Full analysis of your catalogue, a prioritised fix plan and a follow-up review after fixes. On an approved written quote, with no automatic charge and no sales promise: judge from the report.",
  },
  {
    name: "Monitoring — €9/19/29 per month after the pilot",
    price: "€9/19/29/month",
    body: "Regular catalogue checks to catch new errors after every import. Activated only after the pilot, at the tier matching your catalogue size.",
  },
];

export default function TarifsCommerceGuardianPage() {
  return (
    <main className="shell marketing" lang="fr">
      <header className="top">
        <Link className="brand" href="/">
          DAHKA IA
        </Link>
        <div className="top-actions">
          <Link className="plan-cta secondary" href="/en/guides" hrefLang="en">
            English guides
          </Link>
          <Link className="plan-cta secondary" href="/commerce-guardian">
            Commerce Guardian
          </Link>
        </div>
      </header>

      <article className="marketing-body">
        <p className="eyebrow">Commerce Guardian — tarifs en euros (EUR)</p>
        <h1>Tarifs Commerce Guardian</h1>
        <p className="marketing-lead">
          Tous les prix sont en euros. Le diagnostic est gratuit ; le pilote
          accompagné coûte 149 € en paiement unique, sur devis écrit validé ;
          la surveillance à 9/19/29 €/mois s'active après le pilote. Aucun
          paiement n'est prélevé depuis cette page.
        </p>

        <ul className="marketing-highlights">
          {PLANS_FR.map((plan) => (
            <li key={plan.name}>
              <strong>{plan.name}</strong>
              <p>{plan.body}</p>
            </li>
          ))}
        </ul>

        <section>
          <h2>Limites honnêtes</h2>
          <p>
            Commerce Guardian détecte et conseille ; il ne modifie jamais votre
            boutique et ne garantit aucune augmentation des ventes. Pendant la
            phase pilote, l'analyse passe par un export CSV. L'encaissement en
            ligne n'est pas encore ouvert : le pilote se règle après devis écrit
            validé, une fois les conditions de facturation et de conformité
            finalisées. Les mentions légales et conditions de vente complètes
            seront publiées avant tout premier encaissement.
          </p>
        </section>

        <div className="marketing-cta-row">
          <Link className="plan-cta" href="/commerce-guardian">
            Tester mon catalogue gratuitement
          </Link>
          <Link
            className="plan-cta secondary"
            href="/services?offer=commerce-guardian#devis"
          >
            Demander le pilote accompagné — 149 €
          </Link>
        </div>

        <section lang="en">
          <h2>Pricing in euros (EUR)</h2>
          <p>
            All prices are in euros. The diagnostic is free; the guided pilot
            costs €149 as a one-off payment on an approved written quote;
            monitoring at €9/19/29 per month is activated after the pilot. No
            payment is taken from this page.
          </p>
          <ul className="marketing-highlights">
            {PLANS_EN.map((plan) => (
              <li key={plan.name}>
                <strong>{plan.name}</strong>
                <p>{plan.body}</p>
              </li>
            ))}
          </ul>
          <p>
            Commerce Guardian detects and advises; it never modifies your store
            and never guarantees a sales increase. During the pilot phase the
            analysis runs on a CSV export. Online checkout is not open yet: the
            pilot is settled after an approved written quote, once billing and
            compliance terms are finalised. Full legal notices and terms of
            sale will be published before any first payment.
          </p>
          <div className="marketing-cta-row">
            <Link className="plan-cta" href="/commerce-guardian">
              Check my catalogue for free
            </Link>
            <Link
              className="plan-cta secondary"
              href="/services?offer=commerce-guardian#devis"
            >
              Request the guided pilot — €149
            </Link>
          </div>
        </section>
      </article>

      <footer className="foot">
        <Link className="foot-link" href="/">
          Accueil
        </Link>
        {" · "}
        <Link className="foot-link" href="/guides">
          Guides
        </Link>
        {" · "}
        <Link className="foot-link" href="/en/guides" hrefLang="en">
          English guides
        </Link>
        {" · "}
        <Link className="foot-link" href="/commerce-guardian">
          Commerce Guardian
        </Link>
      </footer>
    </main>
  );
}
