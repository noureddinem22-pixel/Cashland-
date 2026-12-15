import Link from "next/link";
import { getLegalConfig } from "../../../lib/legal/config.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact — DAHKA IA",
  alternates: { canonical: "/contact" },
  robots: { index: true, follow: true },
};

export default function ContactPage() {
  const legal = getLegalConfig();

  return (
    <article className="legal-body">
      <h1>Contact</h1>
      <p>
        Une question sur le service, une facture ou vos données personnelles ? Écrivez à{" "}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>.
      </p>

      <h2>Support</h2>
      <p>
        Précisez dans votre message l’objet de votre demande (support technique,
        facturation, données personnelles) et, le cas échéant, l’adresse e-mail utilisée
        lors de la souscription. Ne transmettez jamais de mot de passe ni de données
        bancaires.
      </p>

      <h2>Abonnement et facturation</h2>
      <p>
        La gestion de l’abonnement, des factures et du moyen de paiement se fait depuis le
        portail client du prestataire de paiement, accessible via le lien communiqué lors
        de la souscription.
      </p>

      <h2>Informations légales</h2>
      <p>
        Consultez les <Link href="/mentions-legales">mentions légales</Link>, les{" "}
        <Link href="/cgv">conditions générales de vente</Link> et la{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>
    </article>
  );
}
