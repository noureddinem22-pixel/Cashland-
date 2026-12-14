# Pages légales

Les quatre pages `app/(legal)/` sont livrées avec le code mais restent **fermées**
tant que l'identité de l'éditeur n'est pas configurée.

## Comportement

| État                                         | Résultat                                                  |
| -------------------------------------------- | --------------------------------------------------------- |
| Six valeurs requises absentes ou incomplètes | `404` sur les quatre pages, liens absents du pied de page |
| Six valeurs présentes                        | Pages servies, liens affichés                             |

`npm run check:env` refuse une configuration partielle et signale une adresse
e-mail invalide.

## Variables

Requises : `LEGAL_ENTITY_NAME`, `LEGAL_ENTITY_ADDRESS`, `LEGAL_CONTACT_EMAIL`,
`LEGAL_PUBLICATION_DIRECTOR`, `LEGAL_HOST_NAME`, `LEGAL_HOST_ADDRESS`.

Optionnelles : `LEGAL_ENTITY_FORM`, `LEGAL_SIRET`, `LEGAL_VAT`, `LEGAL_COUNTRY`
(défaut `France`), `LEGAL_UPDATED_AT`.

## Contenu

| Page                | Objet                                                                  |
| ------------------- | ---------------------------------------------------------------------- |
| `/mentions-legales` | Éditeur, directeur de publication, hébergeur, propriété intellectuelle |
| `/cgv`              | Offres, paiement via Polar, reconduction, rétractation, responsabilité |
| `/confidentialite`  | Données, bases légales, sous-traitants, transferts, droits, CNIL       |
| `/contact`          | Support, facturation, renvois légaux                                   |

## Avant l'ouverture commerciale

- Faire relire les textes par un juriste : ce sont des modèles standards, pas un
  avis juridique.
- Ne jamais publier avec des données d'exemple.
- Vérifier que le prestataire de paiement est bien présenté comme marchand de
  référence et que les prix affichés correspondent aux montants facturés.
- Compléter la politique de confidentialité si un nouvel outil (Sentry, analytics)
  est ajouté : il devient un sous-traitant à mentionner.

## Tests

```bash
node --test tests/legal-config.test.js
npm run check:env
```
