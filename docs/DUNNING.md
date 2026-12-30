# Dunning (relance des paiements échoués)

`GET /api/cron/dunning` relance par e-mail les abonnements `past_due` qui n'ont
pas reçu de relance depuis le délai de refroidissement. C'est le seul levier du
code qui protège le MRR sans intervention manuelle.

## Contrat

| Élément   | Valeur                                                                                                    |
| --------- | --------------------------------------------------------------------------------------------------------- |
| Méthode   | `GET` (cron uniquement)                                                                                   |
| Auth      | `Authorization: Bearer $CRON_SECRET` (16 caractères minimum)                                              |
| Gates     | `ACCOUNTS_ENABLED=true` + `DATABASE_URL`, puis `EMAILS_ENABLED=true` + `EMAIL_WEBHOOK_URL` + `EMAIL_FROM` |
| Sélection | `status = 'past_due'`, e-mail connu, `last_dunning_at` nul ou plus vieux que 72 h                         |
| Lot       | 25 abonnements maximum par exécution                                                                      |
| Effet     | un e-mail `payment_failed` (FR par défaut) puis `last_dunning_at = now()`                                 |
| Réponse   | `{ candidates, sent, failed, skipped, cooldownHours, batchLimit }` — aucun e-mail dans la réponse         |

Codes stables : `CRON_NOT_CONFIGURED`, `UNAUTHORIZED`, `ACCOUNTS_DISABLED`,
`EMAILS_DISABLED`, `DUNNING_STORE_UNAVAILABLE`. Toute erreur est fail-closed :
sans configuration, rien n'est envoyé.

## Pourquoi ces garde-fous

- **Cooldown 72 h** : un cron quotidien ne peut pas spammer un client qui a déjà
  reçu sa relance.
- **Marquage après succès seulement** : si la livraison échoue, l'abonnement est
  relancé à la prochaine exécution au lieu d'être perdu.
- **Lot borné** : `maxDuration = 20` reste tenable ; le reste part à l'exécution
  suivante.
- **`timingSafeEqual`** : le jeton cron n'est pas comparé avec `===`.

## Activation

1. `CRON_SECRET` (32+ caractères aléatoires) dans les variables d'environnement.
2. `ACCOUNTS_ENABLED=true` + `DATABASE_URL` (webhooks persistés).
3. `EMAILS_ENABLED=true`, `EMAIL_WEBHOOK_URL`, `EMAIL_FROM`.
4. Ajouter la planification dans `vercel.json` :

```json
"crons": [{ "path": "/api/cron/dunning", "schedule": "0 9 * * *" }]
```

La planification n'est volontairement pas versionnée : sans `CRON_SECRET`, Vercel
enverrait une requête non authentifiée et la tâche échouerait chaque jour dans le
tableau de bord. Ajoutez l'entrée seulement après avoir posé le secret.

## Limites assumées

- **Langue** : `customers` ne stocke pas la locale du client, la relance part en
  français. Ajouter une colonne `locale` au client est un changement de schéma
  distinct.
- **Pas de lien direct de mise à jour** : le message renvoie vers `/pricing`, pas
  vers le portail fournisseur (le portail exige `customerId`, disponible seulement
  côté cookie d'entitlement).
- **Aucune mesure de rétention** : la relance est envoyée, mais son effet
  (récupération du paiement) n'est pas mesuré ici ; il se lit dans les webhooks
  `invoice.paid` suivants.
- Ce n'est pas une séquence de relances multi-étapes (J+1, J+3, J+7) : une seule
  relance par fenêtre de 72 h.

## Tests

`tests/dunning-route.test.js` couvre les 7 chemins (secret absent, jeton faux,
registre désactivé, e-mails désactivés, succès + cooldown, échec de livraison,
base indisponible). `tests/accounts-repository.test.js` couvre les deux requêtes
SQL. `tests/integration/accounts-migration.test.js` vérifie la colonne
`last_dunning_at` sur un PostgreSQL réel (job CI `rls`).
