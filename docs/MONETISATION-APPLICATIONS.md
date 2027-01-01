# Monétisation par application

Chaque application DAHKA ONE a un noyau de revenus : ce qu'elle peut vendre, par
quel canal, dans quelle devise, et ce qui l'en empêche aujourd'hui. Ce document
décrit ce que le code calcule réellement, ce qu'il refuse d'inventer, et ce qui
reste une décision du propriétaire.

## Ce que le noyau fait

Deux modules, une seule vérité :

- `lib/apps/revenue-model.js` — modèle **déclaratif** : canaux, unité de valeur,
  offre de service associée. Pur, sans base, sans réseau, sans compteur. C'est ce
  que la page publique `/apps` lit.
- `lib/apps/monetization.js` — **rapport** : croise le modèle avec l'environnement
  réel (préparation de facturation, `lib/revenue/readiness.js`) et le chemin de
  paiement partagé (`lib/revenue/flow.js`). C'est ce que le CLI et la route
  d'administration publient.

Commandes :

```bash
npm run apps:revenue              # tableau des douze applications
npm run apps:revenue -- --json    # même contenu, exploitable par un script
npm run apps:revenue -- --strict  # sort en 1 tant qu'aucun canal n'est ouvert
npm run apps:revenue -- --app nexus-repair-ai
npm run apps:revenue -- --probe # exécute un vrai select 1 avant de conclure
```

La même donnée est servie par `GET /api/revenue/flow` (jeton d'administration),
sous la clé `appRevenue`.

## Trois canaux, et aucun autre

| Canal | Ce qui est vendu | Ce qui l'ouvre réellement |
| --- | --- | --- |
| `quote` | un devis de service après le résultat de l'application | `LEADS_WEBHOOK_URL` **et** les six valeurs `LEGAL_*` |
| `usage` | l'appel de l'application via l'API facturée `POST /api/apps` | une base (`DATABASE_URL` ou `POSTGRES_URL`) : sans elle, aucune clé d'API n'est authentifiable |
| `commission` | la commission d'affiliation du catalogue Clic Dino | `CLIC_DINO_FEED_URL` |

Un canal qui ne peut pas encaisser est `prepared` et porte **un** code de blocage
plus **une** action propriétaire. Un blocage sans prochaine étape ne serait pas
une information.

Une base **configurée** n'est pas une base **joignable** : avec `--probe`,
`npm run apps:revenue` exécute un vrai `select 1` (`lib/health/database.js`) et
passe le canal `usage` en `degraded` (`ACCOUNTS_UNREACHABLE`) quand la sonde
échoue. `GET /api/revenue/flow` sonde de la même façon. Sans sonde, le rapport
écrit `reachable: null` : il ne prétend jamais avoir vérifié la base.

## Les prix ne sont jamais écrits dans ce module

- Un canal `quote` emprunte les prix de référence réels de
  `lib/services/offers.js` (`diagnostic`, `commerce-guardian`, `automation`,
  `website`, `maintenance`), dans les devises que cette table publie : EUR, USD,
  DZD. `tests/apps-monetization.test.js` compare chaque prix affiché à
  `referencePrices` ; un prix divergent casse le test.
- Un canal `usage` emprunte les quotas réels de `lib/api-products/registry.js`
  (Pro 5 000, Business 50 000, Entreprise sans plafond). Ces quotas vivent là et
  nulle part ailleurs : `lib/billing/plans.js` pilote les prix chargés par le
  fournisseur et ne doit pas être utilisé pour inventer un quota d'API.
- Le prix de l'abonnement Pro par devise reste dans `lib/billing/pricing.js`.
  Le noyau ne le recopie pas : il lit `summary.payment` du flux financier, donc
  un montant affiché ici ne peut pas contredire ce que `/pricing` charge.

Aucune conversion de devise n'existe dans ce module. Une devise sans prix de
référence dans l'offre de service n'apparaît pas dans `quotedCurrencies`.

## L'unité de valeur vient du moteur

`appValueUnits(slug, résultat)` lit le volume facturable **dans la sortie réelle**
de l'application, jamais dans une déclaration marketing :

| Application | Unité | Champ lu |
| --- | --- | --- |
| `clic-dino` | produit affiché | `count` |
| `nexus-business-ai` | prospect qualifié | dossier traité |
| `nexus-repair-ai` | diagnostic | dossier traité |
| `boalem-ai` | fiche de réponse | dossier traité |
| `dzirigpt-infinity` | message préparé | `messages.length` |
| `aura-automation-hub` | étape d'automatisation | `stepCount` |
| `dahka-os` | application surveillée | `counts.total` |
| `dreaming` | document trouvé | `total` |
| `dahka-fin-log` | facture analysée | `invoiceCount` |
| `innovatepro` | idée notée | `ideaCount` (ou 1 en mode unitaire) |
| `proofflow` | preuve contrôlée | `required.length` |
| `projectflow` | tâche planifiée | `taskCount` |

Une sortie inutilisable (`{}`, `null`, un compteur négatif) renvoie `null` :
le noyau ne fabrique pas un volume pour remplir une ligne.

## Ce que le noyau ne fait pas

- Il n'attribue aucun encaissement à une application. Le registre de facturation
  (`dahka_billing.invoice_ledger`) ne porte pas de colonne « application » :
  `attribution.perApp` vaut `false`, `state` vaut `unmeasured` et `netMinor`
  vaut `null`. Ce n'est pas zéro, c'est non mesuré.
- Il ne déclenche aucun paiement, n'ouvre aucun checkout, n'envoie aucun e-mail.
- Il ne prétend pas qu'une application est autonome. Le noyau mesure ; il ne
  décide ni d'un prix, ni d'une dépense, ni d'une publication.
- Il ne remplace pas `npm run revenue:flow` (chemin de l'argent, devises,
  blocages) ni `npm run market:launch` (ouverture par marché). Il ajoute la
  couche « quelle application vend quoi ».

## Ce qui reste une décision du propriétaire

1. Publier un prix d'API séparé (aujourd'hui l'API est incluse dans les offres,
   `plans.features.api` reste `false`).
2. Choisir une commission d'affiliation réelle : aucun pourcentage n'est écrit
   dans le code.
3. Signer les devis : le noyau dit quel devis existe, pas quel devis est accepté.
4. Attribuer un revenu par application demanderait une colonne applicative dans
   le registre de facturation ; tant qu'elle n'existe pas, la vue reste
   `unmeasured`.

## Garde-fous automatisés

- `npm run apps:audit` refuse une application sans modèle de revenus, sans canal
  connu, sans unité de valeur, ou dont la copie FR/EN ne sait pas étiqueter le
  canal et l'unité.
- `tests/apps-monetization.test.js` couvre la parité registre/modèle, les prix
  empruntés aux offres réelles, les volumes lus dans les vrais moteurs, les codes
  de blocage et le déterminisme du rapport.
- `tests/apps-audit.test.js` vérifie que la couche `monetization` fait partie des
  couches auditées.
