import Link from "next/link";
import { getLegalConfig } from "../../../lib/legal/config.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mentions légales — DAHKA IA",
  alternates: { canonical: "/mentions-legales" },
  robots: { index: true, follow: true },
};

export default function MentionsLegalesPage() {
  const legal = getLegalConfig();

  return (
    <article className="legal-body">
      <h1>Mentions légales</h1>
      {legal.updatedAt ? (
        <p className="updated">Dernière mise à jour : {legal.updatedAt}</p>
      ) : null}

      <h2>Éditeur du site</h2>
      <p>
        <strong>{legal.name}</strong>
        {legal.form ? ` — ${legal.form}` : ""}
        <br />
        {legal.address}
        <br />
        {legal.country}
      </p>
      {legal.siret ? <p>SIRET : {legal.siret}</p> : null}
      {legal.vat ? <p>Numéro de TVA intracommunautaire : {legal.vat}</p> : null}
      <p>
        Contact : <a href={`mailto:${legal.email}`}>{legal.email}</a>
      </p>

      <h2>Directeur de la publication</h2>
      <p>{legal.director}</p>

      <h2>Hébergeur</h2>
      <p>
        {legal.hostName}
        <br />
        {legal.hostAddress}
      </p>

      <h2>Objet du service</h2>
      <p>
        Le site met à disposition un assistant conversationnel fondé sur l’intelligence
        artificielle, en français et en darija algérienne. Les réponses sont générées
        automatiquement et peuvent contenir des erreurs. Elles ne constituent ni un
        conseil médical, ni un conseil juridique, ni un conseil financier.
      </p>

      <h2>Propriété intellectuelle</h2>
      <p>
        L’ensemble des éléments du site (textes, interface, marques, logos, code) est
        protégé par le droit de la propriété intellectuelle. Toute reproduction ou
        représentation, totale ou partielle, sans autorisation écrite préalable est
        interdite.
      </p>

      <h2>Données personnelles</h2>
      <p>
        Les traitements de données sont décrits dans la{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>

      <h2>Litiges</h2>
      <p>
        Le présent site est soumis au droit{" "}
        {legal.country === "France" ? "français" : `de ${legal.country}`}. En cas de
        litige, une solution amiable sera recherchée en priorité. Le client consommateur
        peut recourir gratuitement à un médiateur de la consommation dans les conditions
        prévues par le code de la consommation.
      </p>
    </article>
  );
}
