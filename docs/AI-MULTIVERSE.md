# AI MULTIVERSE 6.3 — module Aura / AI Control Center

Centre de contrôle multi-fournisseurs : catalogue, état réel des connexions, rôles
d'agents, planification d'orchestration et garde anti-injection.

Console privée : `/ai-control-center` (`robots: index:false`, absente du sitemap).

## Règle cardinale

Un fournisseur n'est **jamais** affiché « connecté » sans test de connexion réussi.
Une clé présente dans l'environnement donne au mieux `configured` (« clé présente,
non testée »). L'état est recalculé à chaque lecture depuis `process.env` et les
sondes disponibles ; rien n'est mis en cache, rien n'est inventé.

## Fichiers

| Rôle                                              | Fichier                                      |
| ------------------------------------------------- | -------------------------------------------- |
| Catalogue extensible (20 fournisseurs)            | `lib/ai/providers/catalog.js`                |
| Résolution d'état (la seule source de vérité)     | `lib/ai/providers/status.js`                 |
| Sonde de connexion (GET `/models`, lecture seule) | `lib/ai/providers/probe.js`                  |
| Planificateur d'orchestration (pur)               | `lib/ai/orchestrator/engine.js`              |
| Rôles d'agents (16)                               | `lib/ai/agents/roster.js`                    |
| Garde anti-injection de prompt                    | `lib/ai/security/prompt-guard.js`            |
| Comptage coûts / jetons / latence                 | `lib/ai/metering.js`                         |
| Décisions HTTP                                    | `lib/ai/handler.js`                          |
| Copie FR/EN/AR                                    | `lib/ai/copy.js`                             |
| Routes                                            | `app/api/ai/{providers,probe,plan}/route.js` |
| Console                                           | `app/ai-control-center/`                     |

## Catalogue

20 fournisseurs : `openai`, `anthropic`, `google`, `astra-6.3`, `deepseek`,
`mistral`, `meta`, `azure-openai`, `xai`, `alibaba`, `cohere`, `perplexity`,
`nvidia`, `huggingface`, `together`, `fireworks`, `groq`, `openrouter`, `bedrock`,
`cloudflare-workers-ai`.

Chaque entrée déclare : `kind` (forme de requête), `capabilities`, `knownModels`
(indices, jamais présentés comme vérifiés), `baseUrl` ou la raison de son absence.

### Cas honnêtes, pas des trous

- **Astra 6.3** — `identityUnconfirmed`. Identité technique inconnue : aucun
  endpoint, aucune clé lue, aucun appel envoyé. Le statut reste
  `unconfirmed` / `PROVIDER_IDENTITY_UNCONFIRMED` tant qu'un opérateur n'a pas
  fourni l'URL de base et le schéma d'authentification.
- **Meta (Llama)** — `hostedBy` : pas d'API texte de première main. Utilisable
  via Together / Fireworks / Groq / Bedrock.
- **AWS Bedrock** — `requiresSigV4` : le connecteur de signature n'est pas écrit,
  donc `incomplete` / `CONNECTOR_NOT_IMPLEMENTED`.
- **Cloudflare Workers AI** — `requiresAccountId` : l'endpoint est
  `/accounts/{id}/ai/run`, un jeton seul ne suffit pas.
- **Azure OpenAI** — `requiresDeployment` : déploiement + endpoint requis.

## États

`connected` · `configured` · `rejected` · `unreachable` · `incomplete` ·
`unconfirmed` · `unconfigured`.

`canInfer` exige **deux** conditions : une sonde réussie _et_ une forme de requête
pour laquelle un appelant existe réellement dans le dépôt
(`lib/ai/gateway.js`, compatible OpenAI). Anthropic natif, Cohere natif, Bedrock et
Cloudflare restent donc `callerShape` renseigné mais `canInfer: false` : un
connecteur non écrit ne doit pas apparaître dans une table de routage.

## Sonde

`POST /api/ai/probe { provider }` — `GET <baseUrl>/models`, lecture seule, aucun
jeton consommé, `AbortSignal.timeout` 8 s.

Codes stables : `PROVIDER_OK`, `MISSING_CREDENTIALS`, `PROVIDER_UNAUTHORIZED`
(401/403), `PROVIDER_RATE_LIMITED` (429), `PROVIDER_UNREACHABLE` (5xx/réseau),
`PROVIDER_TIMEOUT`, `INVALID_PROVIDER_RESPONSE`, `PROVIDER_NOT_PROBEABLE`.

Preuve par socket réel (serveur local) : clé valide → `PROVIDER_OK` avec les
modèles lus ; clé invalide → `PROVIDER_UNAUTHORIZED` ; serveur muet →
`PROVIDER_TIMEOUT` à 303 ms pour un budget de 300 ms.

## Orchestration

`POST /api/ai/plan { prompt }` renvoie un **plan**, jamais une réponse :
`inferenceExecuted: false` est explicite et `costEstimate` vaut `null`
(`costKnown: false`).

Le plan contient : nature de la tâche + capacités requises, routage primaire
(3 maximum), vérificateur indépendant (jamais le fournisseur qui a produit la
réponse), étapes (`decompose`, `generate`, `compare`, `security-review`,
`consolidate`, `verify` conditionnel, `human-approval` **toujours en dernier**).

Blocages porteurs d'un propriétaire : `NO_CONNECTED_PROVIDER`,
`PROVIDER_NOT_PROBED`, `CONNECTOR_NOT_IMPLEMENTED`, `CAPABILITY_GAP`,
`NO_INDEPENDENT_VERIFIER`.

Les sondes fournies par le client sont **ignorées** : un appelant ne peut pas
déclarer un fournisseur connecté. Le plan ne reflète que ce que le serveur peut
prouver depuis `process.env`.

## Agents

16 rôles : MASTER COORDINATOR, ARCHITECT, SOFTWARE ENGINEER, FULL STACK,
CYBERSECURITY, QA TESTER, DEVOPS, DATABASE, BUSINESS INTELLIGENCE, FINANCE
ANALYST, E-COMMERCE, SEO AND MARKETING, RESEARCH, LEGAL DOCUMENTATION,
CUSTOMER SUPPORT, AUTONOMOUS REPAIR.

Aucun rôle ne détient `execute`. Toute action mutante (`write`, `execute`,
`deploy`, `merge`, `publish`) et toute action sensible (`production_write`,
`payment`, `deletion`, `dns`, `secret_access`) exige une validation humaine.
La lecture n'est jamais bloquée. Un rôle inconnu échoue fermé (`true`).

Le rôle RESEARCH est restreint aux fournisseurs qui consultent réellement le web ;
les autres sont refusés avec `ROLE_RESTRICTS_PROVIDER`.

## Sécurité

`lib/ai/security/prompt-guard.js` :

- `detectInjection` — 7 familles : contournement d'instruction, usurpation de
  rôle, extraction de prompt système, exfiltration de secret, sortie de
  délimiteur, détournement d'outil, texte invisible (zéro-largeur / bidi).
- `wrapUntrusted` — délimite le contenu, neutralise `</` (sinon le contenu peut
  fermer le bloc et poursuivre comme s'il était le prompt de confiance), `<|`,
  `|>`, les caractères de contrôle et le jeton de clôture lui-même.
- `guardDocuments` — agrège le risque ; toute gravité `high` impose
  `requiresHumanReview: true`.

C'est une hausse du coût d'attaque et une pièce à conviction pour un relecteur,
pas une garantie : la validation humaine reste la dernière ligne.

## Coûts

`lib/ai/metering.js` ne compte que des appels réellement effectués. Sans appel :
`measured: false`, `errorRate: null`, `averageLatencyMs: null` — jamais `0 %`.
Une depense n'est enregistrée qu'avec un montant **positif** et une devise ; deux
devises ne sont jamais additionnées.

## Variables d'environnement

Une par fournisseur (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, …), plus un
surchargeur d'URL `<PROVIDER>_BASE_URL`. Azure :
`AZURE_OPENAI_API_KEY` + `AZURE_OPENAI_ENDPOINT`. Astra 6.3 :
`ASTRA_API_KEY` + `ASTRA_BASE_URL` (sans URL, aucun appel).

Aucune clé n'est journalisée, renvoyée ni exposée dans une réponse : le test
`tests/ai-providers.test.js` vérifie qu'aucune valeur secrète n'apparaît dans un
état résolu, et `tests/ai-control-center.test.js` vérifie que le composant client
ne mentionne ni `API_KEY` ni `process.env`.

## Tests

`tests/ai-providers.test.js`, `tests/ai-probe.test.js`,
`tests/ai-orchestrator.test.js`, `tests/ai-roster.test.js`,
`tests/ai-prompt-guard.test.js`, `tests/ai-metering.test.js`,
`tests/ai-control-center.test.js` (parité FR/EN/AR incluse).

La console est dans le gate accessibilité `tests/e2e/a11y.spec.js` (bureau +
mobile).

## Ce qui reste hors périmètre

- **Aucune inférence** n'est exécutée par ce module : il lit, sonde et planifie.
  Le chat produit reste `app/api/chat` → Worker.
- **Aucun historique** n'est persisté (`historyPersisted: false`) : il exige une
  base de données, non garantie sur ce déploiement.
- **Astra 6.3** : identité technique à confirmer par le propriétaire.
- **Connecteurs natifs** Anthropic / Cohere / Bedrock / Cloudflare : non écrits,
  donc non routables, et affichés comme tels.
