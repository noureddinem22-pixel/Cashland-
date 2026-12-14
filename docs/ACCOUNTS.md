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

La migration `db/migrations/0002_billing_accounts.sql` est additive et idempotente.
`revoke all on schema dahka_billing from public` et l'absence de politique RLS
interdisent tout accès hors du rôle serveur.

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
| Événement enregistré       | `202 { received: true, duplicate: false }` |
| Livraison déjà vue         | `202 { received: true, duplicate: true }`  |
| Base indisponible          | `503 WEBHOOK_STORE_UNAVAILABLE`            |

Le `503` provoque une nouvelle livraison côté fournisseur ; l'insertion est idempotente
sur `webhook-id`. Aucun nom d'événement n'est interprété : l'événement brut est stocké
tel quel, la projection sera ajoutée après capture de charges utiles réelles. Côté
Stripe, l'événement vérifié est stocké de la même façon ; une panne de base est
journalisée sans faire échouer la livraison.

## Ce qui n'est pas encore fait

- Projection des événements vers `customers` / `subscriptions` / `license_keys`.
- Récupération d'accès par e-mail.
- Authentification et espace client.

## Tests

```bash
node --test tests/accounts-repository.test.js tests/billing-webhook-persistence.test.js
node --test tests/integration/accounts-migration.test.js   # DATABASE_URL ou PG*
```

Le test de migration s'exécute dans une transaction annulée : il ne laisse aucune
modification, même sur une base non dédiée.
