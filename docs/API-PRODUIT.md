# API facturée (DAHKA Apps)

État au 2026-12-31 : **application et comptage réels, encaissement non branché.**
Les routes existent, refusent proprement, comptent les appels et exposent le quota.
Aucun euro ne peut encore être encaissé dessus : la tarification et l'identité
légale sont des décisions propriétaire (voir `docs/IDENTITE.md`,
`docs/BILLING-LAUNCH-CHECKLIST.md`).

## Ce qui est vendu

Un seul produit, `apps` : `POST /api/apps` exécute une des applications
déterministes du registre (`lib/apps/registry.js`) — qualification, réparation,
marge, TVA, ROAS, briefs. Aucun modèle, aucun réseau, aucun stockage : une réponse
est reproductible à l'octet près, donc facturable à l'appel sans risque de dérive.

```bash
curl -sS https://<site>/api/apps \
  -H "Authorization: Bearer dk_live_<préfixe>_<secret>" \
  -H "content-type: application/json" \
  -d '{"app":"nexus-business-ai","input":{"company":"Test","employees":50,"budgetEur":10000,"timeline":"quarter","need":"devis"}}'
```

Réponse normale : le résultat de l'application plus les en-têtes de quota.

| En-tête                 | Sens                                                               |
| ----------------------- | ------------------------------------------------------------------ |
| `X-RateLimit-Limit`     | quota mensuel inclus dans l'offre (`unlimited` si négocié)         |
| `X-RateLimit-Remaining` | appels restants ce mois, `unknown` si le compteur est indisponible |
| `X-RateLimit-Reset`     | début du mois UTC suivant (ISO 8601)                               |
| `X-API-Product`         | produit appelé (`apps`)                                            |
| `X-RateLimit-Degraded`  | `true` quand le compteur partagé n'a pas répondu                   |

## Codes stables

| Code                     | Statut | Quand                                                 |
| ------------------------ | ------ | ----------------------------------------------------- |
| `API_KEY_INVALID`        | 401    | clé absente, inconnue ou révoquée                     |
| `API_NOT_INCLUDED`       | 403    | offre sans API (Gratuit) ; le corps donne `plan`      |
| `QUOTA_EXCEEDED`         | 429    | quota mensuel dépassé ; `Retry-After` pointe le reset |
| `ACCOUNTS_UNAVAILABLE`   | 503    | aucune base configurée sur ce déploiement             |
| `ACCOUNT_STORE_ERROR`    | 503    | base configurée mais injoignable                      |
| `CROSS_ORIGIN_FORBIDDEN` | 403    | appel navigateur depuis un autre domaine              |
| `UNKNOWN_API_PRODUCT`    | 404    | produit inconnu (jamais un accès libre)               |

Sans clé, `POST /api/apps` reste le chemin anonyme d'origine : même origine,
64 Ko, `no-store`. Une clé ne donne donc jamais _plus_ d'accès qu'un visiteur ;
elle donne un **quota, un comptage et une révocation**.

## Quotas

Déclarés dans `lib/api-products/registry.js`, seule source de vérité (`lib/billing/plans.js`
pilote les prix du fournisseur et ne doit pas servir à inventer un quota d'API) :

| Offre      | Appels inclus / mois | Dépassement         |
| ---------- | -------------------- | ------------------- |
| Gratuit    | 0 (API fermée)       | —                   |
| Pro        | 5 000                | refusé              |
| Business   | 50 000               | possible au contrat |
| Enterprise | négocié (`null`)     | au contrat          |

## Comptage

- Clé Redis `dahka:api:<id de clé>:<AAAA-MM>`, `INCR` + `EXPIRE NX` jusqu'au
  début du mois UTC suivant, en un seul pipeline Upstash (`lib/api-products/metering.js`).
- Un appel n'est décompté **qu'une fois la requête exécutable** : un `app`
  inconnu, un JSON invalide ou une origine refusée ne coûtent rien au client.
- Le dépassement est compté (`used` continue d'augmenter) mais refusé : un
  opérateur voit la pression réelle, le client ne reçoit rien.
- **Sans Upstash, le compteur ne peut pas être partagé** : l'appel est servi et la
  réponse porte `X-RateLimit-Degraded: true`. Refuser tout le monde parce qu'un
  cache est tombé serait pire ; les applications restant déterministes, le risque
  se limite à quelques appels non facturés. Ne pas transformer ce repli en
  silence : l'interface `/compte` l'affiche.

## Ce qu'un client peut lire

`GET /api/account/usage` (session requise) : offre, quota, période, `degraded`,
et pour chaque clé les appels du mois. La section « API facturée » de `/compte`
affiche exactement ces données, sans les recalculer.

## Fraîcheur de l'état

`GET /api/health` expose `subsystems.apiProducts` :
`{ enabled, metering }`. `enabled` suit la présence d'une base de comptes,
`metering` vaut `configured` avec Upstash et `degraded` sans. Un opérateur lit
donc en une requête si l'API peut vendre, compter, ou seulement répondre.

## De l'abonnement au quota

Une clé n'a de valeur que si le quota suit ce que le client paie. `POST
/api/billing/activate` appelle `linkPlanToAccount` (`lib/identity/plan-link.js`)
après avoir vérifié la clé ou l'abonnement : si une session `dahka_session`
existe et que la base est joignable, le plan vérifié est recopié sur
`dahka_identity.accounts.plan`, et la clé d'API hérite donc du bon quota.

Trois garde-fous :

1. **jamais de rétrogradation** — `syncPlanFromEntitlement` compare les rangs de
   `PLAN_IDS` et n'écrit rien si le plan courant est supérieur ;
2. **jamais bloquant** — l'activation réussit même si la base est en panne : le
   cookie d'autorisation reste la source de vérité pour le chat, seul le quota
   d'API est retardé ;
3. **jamais silencieux** — un échec est journalisé (`[identity] plan link failed`).

Sans session (achat sur un autre appareil, clé envoyée par e-mail), aucun lien
n'est fait : le client active sa clé, puis se connecte ; c'est un chemin manuel
assumé, à documenter côté support.

## Ce qui reste, et qui décide

1. **Prix de l'API** : aucune ligne de prix n'existe (`lib/billing/pricing.js` est
   réservé aux prix chargés par le fournisseur). Décision propriétaire : inclure
   l'API dans Pro/Business, ou créer un produit `api` avec ses propres prix.
2. **Facturation du dépassement** : le compteur est prêt, la facturation ne l'est
   pas. Ne pas annoncer « facturé à l'appel » avant qu'une facture existe.
3. **Identité légale** : six `LEGAL_*` + `billing:preflight` avant toute vente.
4. **Plans** : `lib/billing/plans.js` garde `features.api = false` tant qu'aucun
   prix d'API n'est publié ; l'accès réel est décidé par
   `apiAccessForPlan()` dans le registre de l'API.

## Tests

- `tests/api-products-metering.test.js` — période, quotas, `INCR`/`EXPIRE`,
  dépassement compté, panne Redis, lecture groupée sans incrément.
- `tests/api-products-gate.test.js` — 401/403/404/429/503, en-têtes, `Retry-After`,
  mode dégradé, vue de consommation.
- `tests/api-apps-route.test.js` — la route réelle dans les deux modes, y compris
  « un `app` inconnu ne décompte rien » et « une base injoignable ne décompte rien ».
- `tests/identity-plan-link.test.js` — recopie du plan, refus de rétrogradation,
  panne de base non bloquante.
