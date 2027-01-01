# CARTE DE L'UNIVERS (DAHKA ONE UNIVERSE)

`lib/universe/map.js` rend le schéma de l'écosystème sous forme de graphe, et
chaque nœud lit un moteur réel. La carte est calculée à la demande sur
`/nexus-control-tower` et servie par `GET /api/control-tower`.

```
DAHKA ONE UNIVERSE
        |
NEXUS CONTROL TOWER
        |
+-------+--------+
|       |        |
DAHKA  BOALEM   AURA
 AI      AI     CAPITAL
|       |        |
+-------+--------+
        |
 MOTEUR COMMERCIAL
        |
+-------+--------+
|       |        |
Paiements Licences Affiliations
|       |        |
+-------+--------+
        |
 MOTEUR DE REVENUS
        |
    MRR / ARR
        |
 TABLEAU DE BORD
```

## Sources réelles par nœud

| Nœud           | Moteur lu                                   | Statut honnête                                     |
| -------------- | ------------------------------------------- | -------------------------------------------------- |
| `tower`        | `summarizeControlTower()`                   | `ready`, critères prouvés du registre              |
| `dahka_ai`     | `getWorkerConfig` + sonde d'inférence       | `unknown` sans sonde, `ready`/`blocked` avec       |
| `boalem_ai`    | déterministe                                | `ready` (aucun LLM)                                |
| `aura_capital` | `dryRun`                                    | `degraded` (exécution live non branchée)           |
| `payments`     | `revenueReadiness().payment`                | `ready` checkout, `degraded` manuel, `blocked`     |
| `licences`     | `revenueReadiness().payment` + `keyState`   | `degraded` côté serveur, verdict réel en CLI       |
| `affiliations` | `revenueReadiness().affiliate`              | `ready` si `CLIC_DINO_FEED_URL`, sinon `degraded`  |
| `revenue`      | `buildFinancialFlow().summary`              | `ready` si une devise est encaissable, sinon bloqué |
| `mrr_arr`      | —                                           | `unknown` : aucun registre d'abonnements           |
| `dashboard`    | page + supervision                          | `ready`                                            |

## Règle d'honnêteté

- `monetizable` signifie « un canal peut prendre de l'argent », pas « de
  l'argent a été gagné ». `provenRevenueCents` reste `0`.
- `mrrMeasurable` est `false` et le nœud `mrr_arr` est `unknown` : sans registre
  d'abonnements, MRR et ARR ne sont pas mesurables. La carte n'écrit jamais un
  montant récurrent qu'elle ne peut pas prouver.
- Côté serveur, la clé privée d'émission n'est pas présente : `licences` reste
  `degraded` et l'evidence le dit. Un CLI qui fournit `keyState` obtient le
  verdict réel (`ready` ou `blocked` avec le code).
- Aucune valeur d'environnement n'est recopiée : la carte ne publie que des
  statuts et des libellés.

## Intégration

- Page : section « Carte de l'univers » sur `/nexus-control-tower`.
- API : bloc `universe` (`nodes`, `edges`, `summary`) dans `GET /api/control-tower`,
  `Cache-Control: no-store`.
- Copie FR/EN/AR (DZ réutilise l'arabe) via `universeCopy(locale)`.

## Tests

`tests/universe-map.test.js` verrouille : le graphe exact, la déterminisme, le
revenu prouvé à 0, MRR non mesurable, l'absence de fuite de secret, la parité
de copie et le payload de la route.
