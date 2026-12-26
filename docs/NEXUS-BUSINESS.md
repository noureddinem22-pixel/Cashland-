# NEXUS BUSINESS AI (`/nexus-business-ai`)

Application publique de qualification commerciale. Elle répond à une seule question :
**ce prospect B2B mérite-t-il un appel maintenant ?**

## Ce qu'elle fait

L'utilisateur décrit un prospect (entreprise, effectif, budget annuel, échéance, besoin,
outil actuel). L'application renvoie :

- un score sur 100 et un palier A / B / C ;
- le plan recommandé (Pro, Business ou Enterprise) ;
- la prochaine action commerciale ;
- le détail du score par critère, avec le maximum de chaque critère ;
- les mots-clés reconnus dans le besoin ;
- les points de vigilance ;
- les questions de découverte à poser avant l'appel.

Tout est calculé dans le navigateur. Aucun nom, budget ou besoin n'est envoyé, stocké
ou partagé. Aucun modèle génératif n'est appelé : le nom « AI » est une marque produit,
pas une promesse de génération. C'est écrit dans la FAQ et dans l'avertissement.

## Barème

| Critère | Points | Règle |
| --- | --- | --- |
| Taille | 25 | 200 salariés et plus 25 ; 50 à 199 : 20 ; 10 à 49 : 12 ; moins de 10 : 5 |
| Budget | 30 | 5 000 € et plus 30 ; 1 500 à 4 999 : 22 ; 500 à 1 499 : 12 ; 1 à 499 : 5 ; 0 : 0 |
| Échéance | 20 | immédiat 20 ; ce trimestre 12 ; cette année 5 |
| Signaux du besoin | 20 | 5 points par mot-clé reconnu, 4 mots-clés maximum |
| Projet neuf | 5 | outil actuel vide, « aucun », « none », « rien » ou « nothing » |

Paliers : **A** à partir de 75, **B** à partir de 50, **C** en dessous. Plan : Gratuit si budget < 500 € (aucun plan payant recommandé sous le plancher,
le risque `BUDGET_BELOW_PAID` le signale), sinon Enterprise si score ≥ 75 et
effectif ≥ 50, Business si score ≥ 50, sinon Pro. `rankNexusLeads` classe un
portefeuille de prospects de façon déterministe (score décroissant, nom en
départage) et rapporte les entrées invalides sans les noter.

Les mots-clés sont comparés sur des mots entiers (et leur pluriel) : « capital » ne
déclenche pas `api`, « associer » ne déclenche pas `sso`. Signaux reconnus : `api`,
`sso`, `integration`, `support`, `volume`, `equipe`, `team`, `automatisation`,
`automation`, `facturation`, `billing`, `darija`, `multilingue`.

## Alertes

| Code | Sens |
| --- | --- |
| `BUDGET_BELOW_PAID` | budget inférieur au plan payant |
| `LONG_CYCLE` | échéance à l'année |
| `INTEGRATION_UNCONFIRMED` | 200 salariés ou plus sans mot-clé d'intégration |
| `BUDGET_HIGH_SMALL_TEAM` | budget ≥ 1 500 € pour moins de 10 salariés |

## Questions de découverte

| Code | Déclencheur |
| --- | --- |
| `INTEGRATIONS` | 200 salariés ou plus sans `integration` |
| `BUDGET_OWNER` | budget inférieur à 500 € |
| `DECISION_PROCESS` | échéance à l'année |
| `SECURITY` | 200 salariés ou plus sans `sso` |
| `MIGRATION` | un outil existe déjà |
| `VOLUME` | le besoin mentionne `volume` |

## API

`GET /api/nexus-business-ai` renvoie l'échéancier accepté, les signaux, les plafonds du
barème et les valeurs par défaut.

`POST /api/nexus-business-ai` accepte `{ "input": { ... } }` :

```json
{
  "input": {
    "company": "Grand Compte",
    "employees": 300,
    "budgetEur": 6000,
    "timeline": "immediate",
    "need": "api sso integration support volume",
    "existingTool": "aucun"
  }
}
```

Réponse : `{ "app": "nexus-business-ai", "result": { ... } }` avec `score`, `tier`,
`recommendedPlan`, `nextActionCode`, `matchedSignals`, `breakdown`, `breakdownMax`,
`riskCodes`, `questionCodes` et l'entrée normalisée `input`.

La route est same-origin, plafonne le corps à 64 KiB, renvoie `Cache-Control: no-store`
et des codes stables : `NEXUS_INVALID_INPUT` (avec `fields`), `CROSS_ORIGIN_FORBIDDEN`,
`INVALID_JSON`, `REQUEST_TOO_LARGE`, `NEXUS_FAILED`.

Codes de champ : `NEXUS_COMPANY_REQUIRED`, `NEXUS_COMPANY_INVALID`,
`NEXUS_COMPANY_TOO_LONG`, `NEXUS_EMPLOYEES_INVALID`, `NEXUS_EMPLOYEES_RANGE`,
`NEXUS_BUDGET_INVALID`, `NEXUS_BUDGET_RANGE`, `NEXUS_TIMELINE_INVALID`,
`NEXUS_NEED_REQUIRED`, `NEXUS_NEED_INVALID`, `NEXUS_NEED_TOO_LONG`,
`NEXUS_TOOL_INVALID`, `NEXUS_TOOL_TOO_LONG`.

Les nombres acceptent les espaces et la virgule décimale (`« 5 000,50 »` vaut 5000,5).
L'effectif doit être un entier.

## Export CSV

`buildNexusCsv(result)` produit un tableau `;` en UTF-8 avec BOM : identité du prospect,
score, palier, plan, barème détaillé, risques et questions. Les cellules texte qui
commencent par `=`, `+`, `-`, `@`, une tabulation ou un retour chariot sont préfixées
par une apostrophe pour bloquer l'injection de formules.

## Deux contrats, un moteur

`lib/nexus/engine.js` porte le score. `lib/apps/nexus-business.js` réexporte
`qualifyLead`, le contrat historique de DAHKA ONE (`/apps`, `/api/apps`) qui renvoie des
libellés français (`nextAction`, `risks`). La version publique utilise `calculateNexus`
avec des codes stables et des textes localisés. Un seul barème, deux présentations :
les tests `tests/apps-domains.test.js` et `tests/nexus-engine.test.js` vérifient les
deux.

## Offre et état réel

L'outil de qualification est gratuit et local, et la page est servie par le site
de production (vérifié le 2026-12-26 sur
`dahka-chatbot-repaired.vercel.app/nexus-business-ai`). Au 2026-12-26, **aucun
client et aucun prix prouvé** pour NEXUS BUSINESS AI en tant qu'offre autonome :
les plans Pro/Business/Enterprise affichés sont la recommandation de plan du
chatbot DAHKA, pas un devis pour cette application. La page le dit
explicitement (section « Offre et état réel », FR/EN/AR) et renvoie vers un
devis (`/services#devis`) pour un besoin d'équipe.

## Limites assumées

- Le score reflète des informations **déclarées**, pas la probabilité réelle de signer.
- Ce n'est ni un CRM, ni un outil de prospection : aucun contact, aucun suivi, aucun
  e-mail collecté.
- Le budget est exprimé en euros, la devise des plans DAHKA.
- Aucune donnée n'est conservée : recharger la page efface tout.

## Tests

`tests/nexus-engine.test.js` (barème, bornes, normalisation, codes, CSV, parité de copie),
`tests/nexus-route.test.js` (200/400/403/413), `tests/nexus-page.test.js` (JSON-LD,
sitemap, robots, hub, contrat local, offre honnête sans prix inventé) et
`tests/e2e/tools.spec.js`.
