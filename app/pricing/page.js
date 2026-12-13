import Link from "next/link";
import { getBillingConfig } from "../../lib/billing/config.js";
import { formatAmount } from "../../lib/billing/format.js";
import CheckoutButton from "./checkout-button.js";
import LicensePanel from "./license-panel.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tarifs — DAHKA IA",
  robots: { index: false, follow: false },
};

export default function PricingPage() {
  const config = getBillingConfig();

  return (
    <main className="shell pricing">
      <header className="top">
        <Link className="brand" href="/">
          DAHKA + AI
        </Link>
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
          <Link className="plan-cta secondary" href="/">
            Continuer
          </Link>
        </article>

        <article className="plan featured">
          <h2>Pro</h2>
          {config.enabled ? (
            <>
              <p className="price">
                {formatAmount(config.amounts.monthly, config.currency)}
                <span> / mois</span>
              </p>
              <p className="muted">
                ou {formatAmount(config.amounts.yearly, config.currency)} par an
              </p>
            </>
          ) : (
            <p className="price">Tarif à venir</p>
          )}
          <ul>
            <li>Messages illimités dans la limite d&apos;un usage raisonnable</li>
            <li>Français et darija algérienne</li>
            <li>Clé d&apos;activation pour vos autres appareils</li>
            <li>
              Paiement sécurisé par{" "}
              {config.provider === "polar" ? "Polar" : "Stripe"}
            </li>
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

      <LicensePanel enabled={config.ready} />

      <footer className="foot">
        Prix en {config.currency.toUpperCase()}. Taxes applicables selon votre
        pays.{" "}
        <Link className="foot-link" href="/">
          Retour au chat
        </Link>
      </footer>
    </main>
  );
}
