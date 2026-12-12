import { getBillingConfig } from "../../lib/billing/config.js";
import CheckoutButton from "./checkout-button.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tarifs — DAHKA IA",
  robots: { index: false, follow: false },
};

function money(amount, currency) {
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
    }).format(amount / 100);
  } catch {
    return `${(amount / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

export default function PricingPage() {
  const config = getBillingConfig();

  return (
    <main className="shell pricing">
      <header className="top">
        <a className="brand" href="/">
          DAHKA + AI
        </a>
        <span className="pill">Tarifs</span>
      </header>

      <section className="hero">
        <p className="eyebrow">ABONNEMENT</p>
        <h1>Choisissez votre formule</h1>
        <p className="muted">
          Commencez gratuitement. Passez à Pro quand vous en avez besoin.
        </p>
      </section>

      <section className="plans">
        <article className="plan">
          <h2>Gratuit</h2>
          <p className="price">0 €</p>
          <ul>
            <li>
              {config.enforcement
                ? `${config.freeDailyMessages} messages par jour`
                : "Accès gratuit dans la limite du service"}
            </li>
            <li>Français et darija algérienne</li>
            <li>Sans carte bancaire</li>
          </ul>
          <a className="plan-cta secondary" href="/">
            Continuer
          </a>
        </article>

        <article className="plan featured">
          <h2>Pro</h2>
          {config.enabled ? (
            <>
              <p className="price">
                {money(config.amounts.monthly, config.currency)}
                <span> / mois</span>
              </p>
              <p className="muted">
                ou {money(config.amounts.yearly, config.currency)} par an
              </p>
            </>
          ) : (
            <p className="price">Tarif à venir</p>
          )}
          <ul>
            <li>Messages illimités dans la limite d&apos;un usage raisonnable</li>
            <li>Français et darija algérienne</li>
            <li>Paiement sécurisé par Stripe</li>
          </ul>
          {config.ready ? (
            <div className="plan-actions">
              <CheckoutButton interval="monthly">
                S&apos;abonner au mensuel
              </CheckoutButton>
              <CheckoutButton interval="yearly" secondary>
                Choisir l&apos;annuel
              </CheckoutButton>
            </div>
          ) : (
            <p className="notice">Le paiement sera disponible prochainement.</p>
          )}
        </article>
      </section>

      <footer className="foot">
        Prix en {config.currency.toUpperCase()}. TVA et taxes applicables
        calculées au paiement.{" "}
        <a className="foot-link" href="/">
          Retour au chat
        </a>
      </footer>
    </main>
  );
}
