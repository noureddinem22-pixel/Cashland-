# Inventaire des dépôts — 2026-12-13

Périmètre : dépôts accessibles au propriétaire `noureddinem22-pixel`.
Aucun dépôt n'a été supprimé, renommé ou archivé.

## Tableau

| Dépôt | Visibilité | Langage | Taille (Ko) | Dernier push | Fork | État |
| --- | --- | --- | --- | --- | --- | --- |
| `-nexus-v4.` | privé | JavaScript | 1561 | 2026-12-13 | non | non audité |
| `88` | privé | TypeScript | 14 | 2026-09-21 | non | non audité |
| `Acode` | public | JavaScript | 67843 | 2026-10-30 | oui | fork upstream, hors périmètre |
| `Cashland-` | public | JavaScript | 509 | 2026-12-13 | non | **audité, réparé, déployé** |
| `Couscous` | public | TypeScript | 4 | 2026-10-20 | non | non audité |
| `b2b-ai-os` | public | — | 14 | 2026-09-28 | non | non audité |
| `blank-app` | public | Python | 76 | 2026-10-14 | non | non audité, doublon probable |
| `blank-app-1` | public | Python | 41 | 2026-09-27 | non | non audité, doublon probable |
| `blank-app-2` | public | Python | 76 | 2026-10-14 | non | non audité, doublon probable |
| `chatbot` | public | Python | 6 | 2026-09-27 | non | non audité |
| `eve-slack` | privé | TypeScript | 14 | 2026-09-21 | non | non audité |
| `eve-slack-agent` | privé | TypeScript | 14 | 2026-09-20 | non | non audité, doublon probable |
| `feature-flag-launchdarkly` | public | TypeScript | 47 | 2026-09-28 | non | non audité |
| `gdp-dashboard` | public | Python | 126 | 2026-09-27 | non | non audité, doublon probable |
| `gdp-dashboard-1` | public | Python | 125 | 2026-09-21 | non | non audité, doublon probable |
| `gdp-dashboard-2` | public | Python | 125 | 2026-09-27 | non | non audité, doublon probable |
| `gdp-dashboard-3` | public | Python | 125 | 2026-09-27 | non | non audité, doublon probable |
| `gdp-dashboard-template` | public | Python | 128 | 2024-08-09 | oui | fork + template |
| `jev-and-ai-sdk` | privé | TypeScript | 129 | 2026-09-28 | non | non audité |
| `macinis` | public | TypeScript | 14 | 2026-09-28 | non | non audité |
| `marketing-team-eve-template` | privé | TypeScript | 220 | 2026-09-28 | non | non audité |
| `my-vercel-neon-app` | privé | TypeScript | 267 | 2026-09-28 | non | non audité |
| `nextjs-commerce` | public | — | 0 | 2026-10-02 | non | **vide** |
| `nouni` | public | TypeScript | 14 | 2026-09-20 | non | non audité |
| `nouniiii` | public | — | 0 | 2026-10-03 | non | **vide** |
| `slack-agent` | public | TypeScript | 14 | 2026-09-28 | non | non audité |
| `stripe-secret-key-review` | privé | TypeScript | 191 | 2026-09-21 | non | non audité |
| `support-tickets` | public | Python | 6 | 2026-09-27 | non | non audité, doublon probable |
| `support-tickets-1` | public | Python | 6 | 2026-09-27 | non | non audité, doublon probable |
| `vercel-with-neon-postgres` | privé | TypeScript | 267 | 2026-09-28 | non | non audité |

## Groupes de doublons probables

| Groupe | Dépôts | Action proposée |
| --- | --- | --- |
| Blank app | `blank-app`, `blank-app-1`, `blank-app-2` | comparer les arbres, garder un seul modèle |
| GDP dashboard | `gdp-dashboard`, `gdp-dashboard-1`, `gdp-dashboard-2`, `gdp-dashboard-3`, `gdp-dashboard-template` | garder le template et une copie |
| Support tickets | `support-tickets`, `support-tickets-1` | comparer, garder un seul |
| Eve Slack | `eve-slack`, `eve-slack-agent` | comparer, garder un seul |
| Neon | `my-vercel-neon-app`, `vercel-with-neon-postgres` | comparer, garder un seul |
| Nouni | `nouni`, `nouniiii` (vide) | garder `nouni` |
| Commerce | `nextjs-commerce` (vide), `Cashland-` | garder `Cashland-` |

## Limites

- Seul `Cashland-` a été cloné, testé et réparé dans cette phase.
- Les 29 autres dépôts n'ont pas été compilés ni testés : cela demande une phase
  par dépôt, avec accès aux dépendances, secrets et services externes.
- Aucune suppression n'est autorisée. Les doublons sont signalés, pas modifiés.
