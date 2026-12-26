# DAHKA OS

Date : 2026-12-26. Périmètre : module `dahka-os` du socle `Cashland-`
(`lib/apps/dahka-os.js`), slug `/apps/dahka-os`, action `controlTower` de
`/api/apps`, page interne `/dahka-os`. Registre NEXUS : statut EN COURS.

## Nature : socle interne, pas un produit vendable

DAHKA OS agrège l'état de services DAHKA fourni manuellement et calcule un
score, une readiness, des bloqueurs et une prochaine action. Il ne sonde
rien en direct, ne persiste rien et ne vend rien : c'est la brique readiness
partagée par NEXUS CONTROL TOWER (voir `docs/CONTROL-TOWER.md`). La page
`/dahka-os` le présente comme tel, hors index et hors sitemap, sur le modèle
de `/organigramme` ; l'espace exécutable reste `/apps/dahka-os`.

## Contrat du module

- Entrée : `apps`, 1 à 50 objets `{name, status, uptime?, incidents?}`.
  `status` ∈ `up|degraded|down` ; `uptime` 0–100 (défaut 100 si `up`, sinon
  0) ; `incidents` entier 0–1000 (défaut 0).
- Doublons rejetés, comparaison insensible à la casse et aux accents
  (« Café » et « cafe » sont le même service).
- Score : disponibilité moyenne − 3 par service dégradé − 15 par service
  indisponible − 1 par incident ouvert, borné 0–100, arrondi à 2 décimales.
- Readiness :
  - `operational` exige un parc entièrement sain : aucun service dégradé ou
    indisponible, aucun incident ouvert, disponibilité ≥ 99 % partout et
    score ≥ 90. (Correctif du 2026-12-26 : un parc à 92 % ressortait
    `operational` avec un bloqueur et « aucune action requise » ; le seuil
    de 99 % est celui des bloqueurs, les deux ne peuvent plus coexister.)
  - `watch` si le score est ≥ 70 sans remplir ces conditions.
  - `critical` sous 70.
- Bloqueurs : une ligne par service indisponible, dégradé, sous 99 % de
  disponibilité ou avec incidents ouverts.
- Prochaine action priorisée : rétablir les indisponibles, sinon corriger
  les dégradés, sinon clore les incidents, sinon relever les disponibilités
  sous 99 %, sinon continuer la surveillance.

## Preuves et limites (registre, 2026-12-26)

- Tests du module prouvés dans la suite intégrée fusionnée sur `main`
  (904/907, 0 échec) ; verrouillages dans `tests/finition-groupe-c.test.js`
  (operational sans bloqueur, doublons accentués, priorisation).
- Workflow privé « DAHKA OS free safe automation » en échec les 2026-12-23
  et 2026-12-26, logs privés inaccessibles : cause non prouvée depuis ce
  socle, aucun workflow privé touché ici.
- Candidat Vercel `dahka-universe` READY en production le 2026-12-25, lien
  avec DAHKA OS non prouvé ; previews désactivées le 2026-12-26, non pausé.
- Aucune donnée en direct : brancher des sondes réelles (healthchecks
  `lib/monitoring/checks.js`) est un enrichissement à décider, pas un état
  actuel.
