# Acquisition mesurée

Ce document décrit ce que le dépôt mesure réellement entre une visite et un
encaissement, et ce qu'il refuse d'afficher. La règle est la même que pour le
revenu : **un objectif n'est jamais un résultat, et une mesure absente n'est
jamais un zéro**.

## Ce qui est mesuré

Deux mesures indépendantes, jamais fusionnées en un chiffre inventé.

| Mesure | Source réelle | Écrit par |
|---|---|---|
| Tunnel | `funnel_daily_counters(day, event, total)` | `POST /api/events` et `POST /api/funnel` |
| Encaissement | `dahka_billing.invoice_ledger` | webhooks fournisseur, `npm run license:issue` |

Les étapes du tunnel de revenu sont émises par `/api/events` et vivent dans le
même compteur agrégé que les vues marketing (`lib/funnel.js`) :

`landing_view` → `pricing_view` → `order_intent` → `checkout_started` →
`checkout_success`, plus `license_activated`, `upgrade_nudge_shown` et
`upgrade_clicked`.

Une ligne de compteur ne contient qu'un jour, un nom d'événement allowlisté et
un total. Aucune adresse IP, aucun cookie, aucune propriété, aucun e-mail.

## Les trois états

`lib/revenue/acquisition.js` produit toujours l'un des deux états de tunnel, et
l'un des trois états d'encaissement de `lib/revenue/measured.js`.

| État | Signification | Ce qui est affiché |
|---|---|---|
| `measured` | les compteurs ont été lus | les comptes réels, et un taux seulement si ses deux comptes existent |
| `unmeasured` | les compteurs n'ont pas pu être lus | « non mesuré » et le motif stable, aucun chiffre |
| `empty` (revenu) | registre lu, aucun encaissement | « aucun encaissement », jamais « 0,00 € » de résultat |
| `unmeasured` (revenu) | registre illisible | « non mesuré » et le motif, aucun montant |

Un compteur à `configured: false` (pas de base) devient `unmeasured` : il ne
devient jamais « zéro visite ».

## Ce qu'un taux veut dire, et ce qu'il ne dit pas

Un taux n'est calculé que si le numérateur et le dénominateur sont tous deux
mesurés et que le dénominateur est strictement positif. Un dénominateur nul
donne `null` avec `reason: "NO_VOLUME"`.

Trois limites sont publiées avec les chiffres (`notes` de la vue) :

- `events-not-people` — un événement est une action, pas une personne ;
- `revenue-not-attributed-to-a-visit` — un encaissement global n'est pas
  attribué à la visite qui l'a précédé : un visiteur peut payer plus tard ;
- `no-currency-conversion` — aucun taux de change n'est inventé.

`revenuePerLandingViewMinor` n'existe que dans un seul cas : encaissement lu,
**une seule devise**, et au moins une page d'accueil vue. Sinon la valeur est
`null` avec un motif (`MULTI_CURRENCY`, `unmeasured`, `NO_VOLUME`). Un total
multi-devises n'est jamais additionné.

## Surfaces

- `GET /api/funnel?days=30` (jeton admin `LEADS_ADMIN_TOKEN`) renvoie les
  compteurs, leur résumé, le revenu mesuré et le croisement `acquisition`.
  Sans base, la route répond `503 FUNNEL_NOT_CONFIGURED` ; une lecture en échec
  répond `503 FUNNEL_READ_FAILED`.
- `npm run funnel:report [-- --days 30 --json]` imprime le même croisement en
  local, sans écrire et sans réseau. Sans base, il écrit « non mesuré ».
- `/nexus-control-tower` affiche la ligne « Acquisition mesurée » avec les
  quatre comptes, ou « aucun chiffre — tunnel non mesuré » et le motif.

## Diagnostic d'une lecture impossible

Un échec de lecture n'est jamais muet : le code SQLSTATE est journalisé
(`console.error("[funnel] read failed", <code>)`), renvoyé par
`GET /api/funnel` (`sqlState`) et affiché par la tour
(`FUNNEL_READ_FAILED:<code>`). Jamais le message brut du pilote, qui peut
contenir une chaîne de connexion.

| Code | Signification | Correction |
|---|---|---|
| `42501` | privilège refusé (création de table) | `npm run db:doctor --apply` joue `db/migrations/0011_funnel_daily_counters.sql` |
| `42P01` | table absente | même commande |
| `28P01` / `08006` | connexion impossible | vérifier `POSTGRES_URL`/`DATABASE_URL` |

Un `CREATE TABLE` refusé ne masque plus une table lisible : `ensureSchema`
(`lib/funnel.js`) ignore le refus et laisse la lecture rapporter sa propre
erreur. La DDL appartient à `db/migrations/0011_funnel_daily_counters.sql` ; la
création à l'exécution reste un repli pour une base neuve.

## La base répond-elle vraiment ?

`GET /api/health?db=1` exécute un `select 1` (timeout 2,5 s) et publie
`subsystems.database` :

| Champ | Sens |
|---|---|
| `configured` | une variable de connexion existe (`POSTGRES_URL` puis `DATABASE_URL`) |
| `reachable` | une requête a réellement abouti, ici et maintenant |
| `sqlState` | `42501`, `42P01`, `28P01`, `XX000`… jamais le message du pilote |
| `code` | `DATABASE_REACHABLE`, `DATABASE_UNREACHABLE`, `DATABASE_TIMEOUT`, `DATABASE_NOT_CONFIGURED` |

Sans `?db=1`, la route reste bon marché : aucun appel base sur une sonde de
disponibilité ordinaire. `npm run verify:prod` interroge la sonde à chaque
vérification de production et imprime un avertissement — jamais un échec — si
la base est configurée mais injoignable.

## Ce qui reste non mesuré (assumé)

- L'attribution par campagne : les compteurs ne portent aucune propriété, donc
  un encaissement n'est pas rattaché à un `utm`. C'est un choix de conception,
  pas un oubli ; l'attribution commerciale se fait dans le tableau de
  prospection.
- Les visiteurs uniques : sans identifiant stocké, un même visiteur peut
  compter plusieurs fois. Lire des tendances, pas des individus.
- Le revenu récurrent futur (MRR) : le registre contient des encaissements
  réels, pas une projection.

## Extension

Ajouter une étape de tunnel = ajouter son nom à `REVENUE_FUNNEL_EVENTS`
(`lib/funnel.js`), à `ANALYTICS_EVENTS` (`lib/analytics.js`) si le client doit
pouvoir l'émettre, et à `FUNNEL_STEPS` (`lib/revenue/acquisition.js`) si elle
entre dans un taux. `tests/acquisition-engine.test.js` et
`tests/funnel.test.js` encadrent les trois listes.
