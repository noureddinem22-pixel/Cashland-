# NEXUS CONTROL TOWER

Date : 2026-12-27. Registre NEXUS : statut EN COURS.

## Supervision en direct (2026-12-31)

Le dashboard du registre est un instantané daté : il ne dit pas si le service
répond maintenant. `lib/control-tower/supervision.js` (moteur pur) et
`GET /api/control-tower/supervision` (route fine, `Cache-Control: no-store`)
ajoutent cette seconde lecture, mesurée et horodatée.

- Lecture publique : `GET <worker>/health` (8 s de délai) plus la configuration
  réellement lue dans l'environnement. Aucune valeur secrète n'est recopiée :
  seuls des booléens, des codes et des compteurs sortent.
- Sonde d'inférence : `?probe=inference` exige le jeton admin
  (`LEADS_ADMIN_TOKEN` ou `ADMIN_API_TOKEN`, `timingSafeEqual`). C'est le seul
  contrôle qui prouve que le modèle répond, et il coûte une inférence : il ne
  doit jamais être anonyme. Codes stables : `SUPERVISION_PROBE_NOT_CONFIGURED`,
  `SUPERVISION_PROBE_UNAUTHORIZED`, `PREVIEW_WORKER_NOT_CONFIGURED`.
- Verdict : `broken` (Worker, binding IA ou sonde en échec), `unverified`
  (inférence non prouvée), `degraded` (écart de configuration), `healthy`.
  `unverified` passe avant `degraded` volontairement : le 31/12/2026,
  `/api/health` répondait `inference: not_probed` et un tableau vert n'a pas vu
  le moteur mort. Un écart commercial ne doit pas masquer une panne.
- `revenueBlocked` liste séparément les contrôles qui empêchent d'encaisser
  (identité légale, capture de devis, voie de paiement) : le site peut servir
  des pages tout en ne pouvant pas prendre un euro. `proofGaps` liste ce qui
  n'a pas été mesuré.

Contrôles : worker joignable, binding d'inférence, inférence prouvée, limiteur
de débit, identité légale, voie de paiement, capture de devis, e-mails de
rétention, compteur d'usage Pro, persistance des comptes, relance des impayés.
Chacun porte une preuve et, s'il n'est pas vert, une action suivante.

Limites assumées : ce n'est pas un système d'alerte (aucune notification,
aucune astreinte) ; `lib/monitoring/checks.js` reste la collecte externe et ne
sonde pas l'inférence ; le verdict décrit un instant, jamais un revenu — le
revenu prouvé reste 0,00 €. Tests : `tests/control-tower-supervision.test.js`
et `tests/control-tower-supervision-route.test.js`.

## Lot finalisation du 27/12/2026

Moteur dédié `lib/control-tower/` : instantané daté du registre
(`snapshot.js`, 15 applications depuis la resynchronisation du 27/12/2026 au soir, statuts et compteurs de checklist) et
recalcul déterministe (`engine.js`) qui refuse tout instantané incohérent
(somme différente de 14 critères, doublon, statut inconnu). Totaux
verrouillés par `tests/control-tower.test.js` : 1 EN PRODUCTION,
13 EN COURS, 1 BLOQUÉ, 110 prouvés / 35 absents / 65 à vérifier sur 210 (CONTROL TOWER passe de 4/14 à 9/14 : code, dépendances socle, tests, API et sécurité prouvés par ce lot),
revenus prouvés 0,00 €. La page `/nexus-control-tower` affiche le registre
complet FR/EN/AR et `GET /api/control-tower` sert le même instantané en
lecture seule (`Cache-Control: no-store`, aucune donnée personnelle).
Limite inchangée : instantané daté à resynchroniser après chaque mise à
jour du registre, pas de données en direct ; monitoring, base de données,
authentification, sauvegarde propre et commercial restent à vérifier.

## Ce que c'est, et ce que ce n'est pas

CONTROL TOWER n'a pas de slug autonome dans ce socle : c'est l'action
`controlTower` du module DAHKA OS (`lib/apps/dahka-os.js`, contrat dans
`docs/DAHKA-OS.md`), plus le dashboard construit dans l'espace
`nexus-control-tower` à partir du registre NEXUS `apps.json`.

Le dashboard est un instantané daté du registre en lecture seule (15
applications, compteurs recalculés, filtres, checklists, aucun indicateur
inventé) : pas de données en direct. Il doit être régénéré après chaque mise
à jour du registre ; un enrichissement temps réel (API Vercel/GitHub,
healthchecks horodatés) n'est pas construit.

## Preuves et limites (registre, 2026-12-26)

- Healthchecks transverses fusionnés sur `main` (PR #127,
  `lib/monitoring/checks.js`, 7 tests, CI verte) ; le critère monitoring
  reste à vérifier jusqu'à une semaine de bilans datés.
- Candidat Vercel `nexus-control-center-private` prouvé dormant (dernier
  déploiement 2026-12-14, aucun lien prospect/client) et pausé de façon
  réversible le 2026-12-26 ; lien avec CONTROL TOWER jamais prouvé.
- CI `control-tower` en échec le 2026-12-24 dans le dépôt privé, logs
  inaccessibles : cause non prouvée depuis ce socle, aucun workflow privé
  touché ici.
- Readiness, bloqueurs et prochaine action suivent exactement le contrat
  DAHKA OS, y compris le correctif du 2026-12-26 (`operational` impossible
  avec un bloqueur). Verrouillages : `tests/finition-groupe-c.test.js`.

## Entité Google et vagues de marché

Deux blocs supplémentaires sont calculés à chaque rendu, jamais saisis :

- **Entité Google** (`lib/control-tower/google-entity.js`) : neuf contrôles lus dans
  la configuration réelle et dans `auditOrganization` (nœud `Organization`, https,
  logo, contact, `sameAs`, identité légale, preuve Search Console, `lastmod`,
  JSON-LD). Le module ne renvoie que des booléens, des codes et des compteurs :
  aucune valeur configurée n'est affichée.
- **Vagues de marché** (`lib/billing/markets.js`) : chaque devise du livre de prix
  appartient à une vague et à un pays pilote ; la tour affiche les devises vendables
  par vague et le nombre de marchés prêts sans bloqueur (`strictReady`).

`GET /api/control-tower` expose `snapshot`, `google` et `markets` avec
`Cache-Control: no-store`. La même porte est exécutable en CLI :
`npm run market:launch -- --strict`.

## Audit d'ingénierie exécutable (2026-12-31)

La tour affiche l'état ; `npm run audit:complete` le prouve. Une seule commande
exécute les neuf étapes (audit, inventaire, P0, services, tests, sécurité,
préproduction, déploiement contrôlé, supervision et monétisation) et imprime un
rapport daté. `fail` ne désigne qu'un défaut de code ; une configuration
propriétaire manquante est `blocked`, jamais confondue. Moteur pur
`lib/audit/pipeline.js`, script `scripts/audit-complete.mjs`, doc
`docs/AUDIT-COMPLETE.md`, tests `tests/audit-pipeline.test.js`. Le revenu prouvé
reste 0 : la commande lit le flux financier, elle ne le calcule pas.

## Carte de l'univers

`lib/universe/map.js` rend le schéma DAHKA ONE UNIVERSE → NEXUS CONTROL TOWER →
trois IA → moteur commercial → paiements/licences/affiliations → moteur de
revenus → MRR/ARR → tableau de bord. Chaque nœud lit un moteur réel ; MRR et ARR
restent non mesurables tant qu'aucun registre d'abonnements n'existe. La carte
est affichée sur `/nexus-control-tower` et servie dans `GET /api/control-tower`.
Doc : `docs/UNIVERSE-MAP.md`, tests : `tests/universe-map.test.js`.
