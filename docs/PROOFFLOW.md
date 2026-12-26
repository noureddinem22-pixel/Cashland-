# PROOFFLOW

Date : 2026-12-26. Périmètre : module `lib/apps/proofflow.js` du dépôt
`Cashland-`, exposé dans l'espace `/apps/proofflow` et via `POST /api/apps`
(`{ "app": "proofflow", "input": { ... } }`), comme les onze autres
applications DAHKA ONE (voir `docs/APPLICATIONS.md`).

## Ce que fait le module

PROOFFLOW contrôle, avant livraison ou validation, que les preuves exigées
pour un type de livrable sont présentes. C'est une logique pure et
déterministe : aucun appel réseau, aucune écriture en base, aucun fichier
stocké, aucun paiement déclenché. Le résultat est calculé pour la requête
et peut être exporté en JSON/CSV depuis l'espace de travail
(`POST /api/apps/export`).

Le contrôle porte sur la **présence déclarée** des preuves, pas sur leur
contenu ni sur leur validité juridique, comptable ou commerciale. Une porte
`pass` signifie « la liste exigée est complète », rien de plus.

## Entrées

| Champ | Type | Valeurs |
| --- | --- | --- |
| `deliverable` | texte (obligatoire) | `service`, `invoice`, `product`, `partnership` |
| `proofs` | tableau de textes (0 à 100) | libellés canoniques ou alias français ci-dessous |

Toute preuve non textuelle est rejetée (`INVALID_INPUT`) plutôt que
convertie silencieusement. Les doublons sont dédupliqués, la casse et les
accents sont normalisés (`Facture`, `bon de livraison`, `accord signé`
sont acceptés).

## Preuves exigées par livrable

| Livrable | Preuves canoniques exigées | Alias français acceptés |
| --- | --- | --- |
| `service` (prestation) | `quote`, `contract`, `delivery_note`, `invoice` | devis, contrat, bon/bordereau de livraison, facture |
| `invoice` (facture) | `invoice`, `payment_proof` | facture, preuve/justificatif/reçu de paiement |
| `product` (produit) | `supplier_rights`, `stock_check`, `delivery_proof` | droits/autorisation fournisseur, contrôle/vérification stock, preuve de livraison |
| `partnership` (partenariat) | `signed_agreement`, `contact_proof`, `scope` | accord/convention signé(e), preuve de contact, périmètre, cahier des charges |

## Sortie

```json
{
  "deliverable": "service",
  "required": ["quote", "contract", "delivery_note", "invoice"],
  "present": ["quote", "contract", "invoice"],
  "missing": ["delivery_note"],
  "extra": [],
  "unknown": [],
  "completenessPercent": 75,
  "complete": false,
  "gate": "blocked",
  "nextAction": "Fournir : delivery_note."
}
```

- `present` / `missing` : partition des preuves exigées.
- `extra` : preuves fournies hors liste exigée ; `unknown` : sous-ensemble
  de `extra` qui ne correspond à aucune preuve canonique connue (probable
  faute de libellé, signalée plutôt qu'ignorée).
- `completenessPercent` : part des preuves exigées présentes, arrondie.
- `gate` : `pass` si et seulement si `missing` est vide, sinon `blocked`.
- `nextAction` : prochaine étape concrète (fournir les manquantes, ou
  archiver et valider si complet).

## Exemple d'appel

```bash
curl -X POST https://<hôte>/api/apps \
  -H 'content-type: application/json' \
  -d '{"app":"proofflow","input":{"deliverable":"service","proofs":["devis","contrat","facture"]}}'
```

L'API exige la même origine que le site, un corps JSON de 64 Ko maximum,
et répond avec `Cache-Control: no-store` et des codes d'erreur stables
(`UNKNOWN_APP`, `INVALID_INPUT`, …).

## Offre commerciale — état honnête

- Un produit **ProofFlow à 49,00 €** figure au catalogue Stripe (constat
  en lecture seule du 2026-12-26, registre NEXUS). C'est un prix de
  catalogue, pas un prix validé par le marché.
- **Aucune vente n'est prouvée** : 0 paiement et 0 vente constatés à cette
  date. Ne pas présenter PROOFFLOW comme un produit ayant des clients ou
  des revenus.
- Le module et la page `/apps/proofflow` ne déclenchent aucun paiement et
  ne sont pas branchés sur un checkout. Toute mise en vente réelle exige
  au préalable le statut de facturation/conformité du vendeur et une
  décision explicite du propriétaire.
- Hypothèse de positionnement (non validée) : configuration ou service de
  vérification de preuves pour PME et marchands, par exemple en amont
  d'une livraison ou d'un partenariat.

## Limites connues

- Pas de dépôt ni de lecture de pièces jointes : seuls les libellés sont
  contrôlés, pas les documents.
- Pas de signature, pas d'horodatage probant, pas d'archivage : une
  « checklist signée » reste à construire si le produit est poursuivi.
- Pas d'historique par utilisateur : rien n'est persisté entre deux appels.
- La page Cloudflare `proofflow-global` et le projet Vercel
  `proofflow-global-dahka` existent hors de ce dépôt ; leur contenu servi
  n'est pas décrit ici et doit être revérifié séparément.

## Vérification

```bash
node --test tests/finition-code-b.test.js tests/os-dreaming-proofflow.test.js tests/apps-domains.test.js
npm run lint
npm test
```
