import Link from "next/link";
import { getLegalConfig } from "../../../lib/legal/config.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Conditions générales de vente — DAHKA IA",
  alternates: { canonical: "/cgv" },
  robots: { index: true, follow: true },
};

export default function CgvPage() {
  const legal = getLegalConfig();

  return (
    <article className="legal-body">
      <h1>Conditions générales de vente</h1>
      {legal.updatedAt ? (
        <p className="updated">Dernière mise à jour : {legal.updatedAt}</p>
      ) : null}

      <h2>1. Objet</h2>
      <p>
        Les présentes conditions régissent la vente de l’accès à l’assistant
        conversationnel DAHKA IA, édité par {legal.name}, ci-après « l’éditeur ». Toute
        souscription implique l’acceptation sans réserve des présentes conditions.
      </p>

      <h2>2. Service</h2>
      <p>
        Le service génère des réponses à partir d’un modèle d’intelligence artificielle.
        Les réponses sont automatiques, peuvent comporter des erreurs et ne constituent
        pas un conseil professionnel. L’utilisateur reste responsable de l’usage qu’il en
        fait.
      </p>

      <h2>3. Offres et prix</h2>
      <p>
        Deux offres sont proposées : une offre gratuite avec un quota quotidien de
        messages, et une offre Pro par abonnement. Les prix applicables sont ceux affichés
        sur la page <Link href="/pricing">Tarifs</Link> au moment de la commande. Le
        montant effectivement facturé est celui présenté sur la page de paiement, taxes
        applicables incluses lorsqu’elles s’appliquent.
      </p>

      <h2>4. Commande et paiement</h2>
      <p>
        Les paiements sont traités par Polar, prestataire de paiement agissant comme
        marchand de référence. Polar émet la facture et gère les taxes applicables.
        L’éditeur ne reçoit ni ne stocke les données de carte bancaire.
      </p>

      <h2>5. Durée, reconduction et résiliation</h2>
      <p>
        L’abonnement est souscrit pour la période choisie (mensuelle ou annuelle) et se
        reconduit automatiquement à chaque échéance. Il peut être résilié à tout moment
        depuis le portail client du prestataire de paiement. La résiliation prend effet à
        la fin de la période en cours ; la période déjà réglée n’est pas remboursée, sauf
        disposition légale contraire.
      </p>

      <h2>6. Droit de rétractation</h2>
      <p>
        Conformément aux articles L221-18 et suivants du code de la consommation, le
        client consommateur dispose d’un délai de 14 jours à compter de la souscription
        pour exercer son droit de rétractation, sauf exception légale, notamment lorsque
        le service a été pleinement exécuté avec son accord préalable exprès et
        renoncement à ce droit. La demande s’effectue par e-mail à{" "}
        <a href={`mailto:${legal.email}`}>{legal.email}</a> ; le remboursement est réalisé
        par le prestataire de paiement.
      </p>

      <h2>7. Disponibilité</h2>
      <p>
        L’éditeur met en œuvre les moyens raisonnables pour assurer la disponibilité du
        service. Des interruptions peuvent survenir pour maintenance, mise à jour ou en
        cas d’incident chez un prestataire. L’offre gratuite ne comporte aucune garantie
        de disponibilité.
      </p>

      <h2>8. Usage raisonnable</h2>
      <p>
        L’offre Pro est soumise à un usage raisonnable. Un plafond quotidien peut
        s’appliquer afin de préserver la qualité du service et d’éviter les abus. Toute
        utilisation automatisée massive, frauduleuse ou contraire à la loi peut entraîner
        la suspension de l’accès.
      </p>

      <h2>9. Responsabilité</h2>
      <p>
        L’éditeur ne peut être tenu responsable des décisions prises sur la base des
        réponses générées, ni d’un usage du service pour des questions médicales,
        juridiques ou financières critiques. La responsabilité de l’éditeur est limitée,
        dans les limites permises par la loi, au montant payé au cours des douze derniers
        mois.
      </p>

      <h2>10. Propriété intellectuelle</h2>
      <p>
        L’accès au service ne confère aucun droit de propriété sur l’application, son code
        ou ses marques. L’utilisateur conserve la responsabilité des contenus qu’il
        transmet.
      </p>

      <h2>11. Données personnelles</h2>
      <p>
        Les traitements sont décrits dans la{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>

      <h2>12. Réclamations et médiation</h2>
      <p>
        Toute réclamation doit être adressée à{" "}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>. Le client consommateur peut
        recourir gratuitement à un médiateur de la consommation dans les conditions
        prévues par le code de la consommation.
      </p>

      <h2>13. Droit applicable</h2>
      <p>
        Les présentes conditions sont soumises au droit{" "}
        {legal.country === "France" ? "français" : `de ${legal.country}`}. Les tribunaux
        compétents sont ceux prévus par la loi applicable.
      </p>
    </article>
  );
}
