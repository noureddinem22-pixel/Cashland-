import Link from "next/link";
import { getLegalConfig } from "../../../lib/legal/config.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Politique de confidentialité — DAHKA IA",
  alternates: { canonical: "/confidentialite" },
  robots: { index: true, follow: true },
};

export default function ConfidentialitePage() {
  const legal = getLegalConfig();

  return (
    <article className="legal-body">
      <h1>Politique de confidentialité</h1>
      {legal.updatedAt ? (
        <p className="updated">Dernière mise à jour : {legal.updatedAt}</p>
      ) : null}

      <h2>Responsable du traitement</h2>
      <p>
        {legal.name}, {legal.address}, {legal.country}. Contact :{" "}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>.
      </p>

      <h2>Données traitées</h2>
      <table>
        <thead>
          <tr>
            <th>Donnée</th>
            <th>Finalité</th>
            <th>Base légale</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Messages envoyés à l’assistant</td>
            <td>Générer une réponse</td>
            <td>Exécution du contrat</td>
          </tr>
          <tr>
            <td>Adresse IP et données techniques</td>
            <td>Sécurité et limitation de débit</td>
            <td>Intérêt légitime</td>
          </tr>
          <tr>
            <td>Cookies fonctionnels (quota, accès Pro)</td>
            <td>Maintenir la session et l’abonnement</td>
            <td>Exécution du contrat</td>
          </tr>
          <tr>
            <td>Identifiants de facturation</td>
            <td>Gérer l’abonnement et les factures</td>
            <td>Exécution du contrat, obligations légales</td>
          </tr>
        </tbody>
      </table>
      <p>
        Les numéros de carte bancaire ne sont jamais reçus ni stockés par l’éditeur : les
        paiements sont traités par le prestataire de paiement.
      </p>

      <h2>Destinataires et sous-traitants</h2>
      <ul>
        <li>Vercel Inc. — hébergement de l’application.</li>
        <li>Cloudflare, Inc. — exécution du modèle et limitation de débit.</li>
        <li>Polar — traitement des paiements et facturation.</li>
        <li>Upstash — compteur d’usage côté serveur, lorsqu’il est configuré.</li>
      </ul>
      <p>
        Ces prestataires agissent sur instruction et présentent des garanties
        contractuelles conformes au règlement (UE) 2016/679.
      </p>

      <h2>Transferts hors Union européenne</h2>
      <p>
        Certains prestataires sont établis aux États-Unis. Les transferts reposent sur les
        clauses contractuelles types de la Commission européenne ou sur un mécanisme
        d’adéquation applicable.
      </p>

      <h2>Durées de conservation</h2>
      <ul>
        <li>
          Messages : traités pour générer la réponse et non conservés par l’application.
        </li>
        <li>
          Journaux techniques : conservés pendant la durée nécessaire à la sécurité et au
          diagnostic.
        </li>
        <li>
          Données de facturation : conservées pendant la durée de la relation
          contractuelle et les délais légaux.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        Le site utilise uniquement des cookies fonctionnels : quota de messages et accès à
        l’offre Pro. Ils sont nécessaires au service et ne servent ni à la publicité ni au
        suivi comportemental. Aucun traceur publicitaire n’est déposé.
      </p>

      <h2>Vos droits</h2>
      <p>
        Vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation,
        d’opposition et de portabilité. Pour l’exercer, écrivez à{" "}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>. Une réponse est apportée dans
        les délais prévus par la réglementation.
      </p>
      <p>
        Vous pouvez également introduire une réclamation auprès de la CNIL (www.cnil.fr)
        ou de l’autorité de contrôle compétente.
      </p>

      <h2>En savoir plus</h2>
      <p>
        Consultez les <Link href="/cgv">conditions générales de vente</Link> et les{" "}
        <Link href="/mentions-legales">mentions légales</Link>.
      </p>
    </article>
  );
}
