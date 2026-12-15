# Comptes et état de facturation durable

Le cookie d'entitlement et la clé `DAHKA-...` restent la source d'accès immédiate.
Cette couche ajoute un stockage durable, utilisé plus tard pour la récupération et la
projection des événements fournisseur.

## Activation

| Variable                | Rôle                                                           |
| ----------------------- | -------------------------------------------------------------- |
| `ACCOUNTS_ENABLED=true` | Active la persistance. Sans elle, le webhook reste un journal. |
| `DATABASE_URL`          | Base PostgreSQL. Sans elle, la persistance est refusée.        |
| `DATABASE_SSL=disable`  | Désactive TLS pour une base locale uniquement.                 |

Le drapeau est volontairement fermé : `ACCOUNTS_ENABLED` seul ne suffit pas, il faut
aussi `DATABASE_URL`.

## Schéma `dahka_billing`

| Table            | Contenu                                                       |
| ---------------- | ------------------------------------------------------------- |
| `customers`      | Client fournisseur : e-mail, fournisseur, identifiant client. |
| `subscriptions`  | Abonnement : statut, prix, fin de période.                    |
| `license_keys`   | Clé fournisseur : préfixe, statut, date de révocation.        |
| `webhook_events` | Événement brut, clé primaire = `webhook-id`.                  |
| `invoice_counters` | Compteur de séquence par exercice.                          |
| `invoice_ledger` | Archive des factures fournisseur, en ajout seul.              |

La migration `db/migrations/0002_billing_accounts.sql` est additive et idempotente.
`revoke all on schema dahka_billing from public` et l'absence de politique RLS
interdisent tout accès hors du rôle serveur. La migration
`db/migrations/0003_invoice_ledger.sql` ajoute le registre des factures.

## Webhook

`lib/billing/webhook-handler.js` vérifie la signature Standard Webhooks, puis :
`app/api/billing/webhooks/route.js` fait de même pour Stripe et écrit dans la même
table `webhook_events` (clé primaire = identifiant d'événement Stripe) quand les
comptes sont activés.

| Situation                  | Réponse                                    |
| -------------------------- | ------------------------------------------ |
| Signature invalide         | `401 INVALID_SIGNATURE`                    |
| Corps trop grand (> 64 Ko) | `413 REQUEST_TOO_LARGE`                    |
| JSON invalide              | `400 INVALID_JSON`                         |
| Comptes désactivés         | `202 { received: true }`                   |
| Événement enregistré       | `202 { received: true, duplicate: false, projected }` |
| Livraison déjà vue         | `202 { received: true, duplicate: true, projected }`  |
| Base indisponible          | `503 WEBHOOK_STORE_UNAVAILABLE`            |

Le `503` provoque une nouvelle livraison côté fournisseur ; l'insertion est idempotente
sur `webhook-id`. Côté Stripe, l'événement vérifié est stocké de la même façon ; une
panne de base est journalisée sans faire échouer la livraison.

## Projection

`lib/accounts/projection.js` traduit un événement vérifié en lignes durables :

| Événement Stripe | Effet |
| ---------------- | ----- |
| `checkout.session.completed` | `customers` (e-mail + identifiant client) |
| `customer.subscription.*` | `customers` puis `subscriptions` (statut, prix, fin de période) |
| `invoice.paid` | statut `active`, fin de période et ligne dans `invoice_ledger` |
| `invoice.payment_failed` | statut `past_due`, période conservée, ligne dans `invoice_ledger` |

Côté Polar : `subscription.*`, `order.paid` et `benefit_grant.*`. Une clé de licence
n'est stockée que sous forme de préfixe de 12 caractères, jamais en clair.

La projection est **best effort** : un échec est journalisé et ne transforme jamais
une livraison valide en boucle de retry. Elle n'écrase pas le fournisseur comme
source de vérité.

## Registre des factures

`invoice_ledger` archive les factures émises par le fournisseur avec un numéro
local : `DAHKA-<exercice>-<séquence>`, par exemple `DAHKA-2026-0001`.

- `repository.recordInvoice()` alloue le numéro et insère la ligne dans la même
  transaction. Un rollback rend le numéro, donc la séquence reste sans trou.
- L'allocation du compteur verrouille la ligne `invoice_counters` de l'exercice :
  deux livraisons simultanées ne peuvent pas obtenir le même numéro.
- Une facture déjà connue (`provider`, `provider_invoice_id`) renvoie la ligne
  existante sans consommer de numéro.
- Un déclencheur refuse tout `UPDATE` et `DELETE`, y compris pour le rôle
  propriétaire : une facture émise ne se réécrit jamais.
- Les factures ponctuelles sans abonnement sont archivées aussi : c'est le cas
  des prestations vendues hors abonnement.
- Le fournisseur `manual` couvre les ventes encaissées hors prestataire :
  `npm run license:issue -- --invoice --amount <centimes> --email <client>`
  enregistre la vente en `paid` après émission de la clé.

Limites : ce registre n'émet pas de PDF et ne remplace pas la facture du
fournisseur. La numérotation, les mentions obligatoires et la conservation
doivent être validées par un comptable avant toute vente.

## Export comptable

```bash
DATABASE_URL=postgres://… npm run accounting:export -- --year 2026 --sep ";" --out factures-2026.csv
```

Le CSV reprend une ligne par facture : numéro, date d'émission, exercice,
séquence, fournisseur, identifiant fournisseur, statut, devise, montants payé et
dû en décimal, identifiant client, date d'enregistrement. Sans `--year`, tous les
exercices sont exportés. Les dates sont en ISO 8601 et les valeurs qui
commencent par `=`, `+`, `-` ou `@` sont neutralisées pour éviter l'injection de
formules dans un tableur.

## Repli durable

Quand `/api/billing/status` ne peut pas joindre le fournisseur, il lit
`subscriptions` (statut actif et fin de période future) pour maintenir l'accès d'un
client payant. Le plan accordé est celui du cookie signé, jamais un plan supérieur.
Un cookie expiré ou une ligne annulée ne donnent aucun accès.

## Ce qui n'est pas encore fait

- Récupération d'accès par e-mail.
- Authentification et espace client.
- Rapprochement automatique entre lignes durables et fournisseur (le repli ne
  s'applique qu'en panne de vérification).
- Génération et archivage du PDF de facture : le registre ne stocke que les
  références fournisseur et les montants.

## Tests

```bash
node --test tests/accounts-repository.test.js tests/billing-webhook-persistence.test.js
node --test tests/integration/accounts-migration.test.js   # DATABASE_URL ou PG*
```

Le test de migration s'exécute dans une transaction annulée : il ne laisse aucune
modification, même sur une base non dédiée.
