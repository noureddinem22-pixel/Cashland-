# AI MULTIVERSE 6.3 — module Aura / AI Control Center

Centre de contrôle multi-fournisseurs : catalogue, état réel des connexions, rôles
d'agents, planification d'orchestration et garde anti-injection.

Console privée : `/ai-control-center` (`robots: index:false`, absente du sitemap)
et **protégée par jeton** (voir « Accès » ci-dessous).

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

## Boucle complète : plan → approbation → exécution

`POST /api/ai/run` est le seul point d'entrée qui peut réellement exécuter une
inférence. Il sonde **côté serveur** d'abord (un client ne peut pas déclarer une
connexion), planifie à partir de ces sondes réelles, refuse de lancer sans une
approbation liée au `planId`, puis délègue à l'exécuteur avec un vrai appelant.

Avec une clé valide et une approbation correcte, la chaîne produit une réponse
réelle : mesuré en local de bout en bout sur un fournisseur déclaré (sonde
`max_tokens: 1`, puis l'appel réel), `execution.code: EXECUTED`,
`inferenceExecuted: true`, `meter.calls: 1`, 6 tokens d'entrée / 5 de sortie.
Sans clé : `NOT_EXECUTABLE` et zéro appel. Sans approbation : `APPROVAL_REQUIRED`
et un seul appel — la sonde, jamais l'inférence.

`inferenceExecuted` vaut toujours `execution.executed === true` : un `200` ne
signifie jamais « une réponse a été produite ».

## Fournisseurs déclarables (Astra 6.3)

Astra 6.3 est nommé dans le cahier des charges mais son identité technique n'est
pas publique. La coder en dur serait une invention. L'opérateur la **déclare**,
et le système la **vérifie** :

| Variable           | Rôle                                       |
| ------------------ | ------------------------------------------ |
| `ASTRA_BASE_URL`   | endpoint, **HTTPS obligatoire**            |
| `ASTRA_MODEL`      | identifiant exact du modèle, jamais deviné |
| `ASTRA_AUTH_STYLE` | `bearer` ou `x-api-key`                    |
| `ASTRA_API_KEY`    | la clé                                     |

Tant qu'une seule manque, l'état reste `unconfirmed` et le champ
`missingDeclaration` nomme la variable exacte à poser. Une fois complet, l'état
passe à `configured` — **pas** `connected` : seule une sonde réussie le fait.

La sonde d'un fournisseur déclaré est une **complétion de 1 token** (`/chat/completions`,
`max_tokens: 1`), parce qu'un endpoint inconnu peut ne pas exposer `/models`. Un
`200` dont le corps n'est pas une complétion est refusé (`INVALID_PROVIDER_RESPONSE`).

**HTTPS est obligatoire** : une clé va être envoyée à cette URL. Seule exception,
une adresse de bouclage hors production (`127.0.0.1`, `localhost`), ce qui permet
de prouver la chaîne sur un vrai socket sans jamais affaiblir un endpoint déployé.
Vérifié en direct : en production la même configuration est refusée avec
`invalidDeclaration: ["ASTRA_BASE_URL"]`.

## Accès (obligatoire)

La console révèle quels fournisseurs détiennent une clé, et `/api/ai/probe` envoie
une vraie requête avec la clé du serveur (donc consomme le quota du fournisseur).
Ce ne sont pas des données publiques.

- `AI_CONTROL_TOKEN` (16 caractères minimum), ou `ADMIN_API_TOKEN` en repli. Si les
  deux sont posés, **seul** `AI_CONTROL_TOKEN` est accepté : une seule autorité.
- Sans jeton configuré : **503** `AI_CONTROL_NOT_CONFIGURED` sur les trois routes, et
  la page affiche « Console désactivée » — aucun nom de fournisseur ne fuit.
- Mauvais jeton : **401** + `WWW-Authenticate: Bearer realm="dahka-ai"`.
- Comparaison en temps constant (`timingSafeEqual`), longueurs différentes refusées
  sans exception.
- Le jeton saisi reste **en mémoire du composant** : ni `localStorage`, ni
  `sessionStorage`, ni cookie. Fermer l'onglet l'efface. Un test lit le fichier
  client et échoue si un stockage navigateur réapparaît.

Preuve en direct : sans jeton `503` ; jeton faux `401` ; jeton valide `200` avec
20 fournisseurs / 0 connecté, plan `executable:false`, sonde
`MISSING_CREDENTIALS`.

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

## Exécution (`lib/ai/orchestrator/execute.js`)

Le planificateur décide _ce qui_ tournerait ; l'exécuteur le lance, et **s'arrête
exactement là où il doit**. Aucune requête réseau ici : l'appelant est injecté, ce
qui rend chaque branche testable sans clé ni jeton dépensé.

Trois conditions, dans cet ordre, et chacune produit un code stable :

1. `NOT_EXECUTABLE` — le plan n'a aucun fournisseur capable d'inférer.
2. `NO_CALLER` — aucun appelant injecté (défaut de configuration).
3. `APPROVAL_REQUIRED` — le plan contient une étape sensible et l'approbation est
   absente, malformée ou liée à un **autre** `planId`.
4. `BUDGET_EXCEEDED` — la dépense mesurée dépasse la limite de la devise.

Une approbation n'est valable que sous la forme
`{ approved: true, by: "<opérateur>", planId: "<planId>" }`. Un simple `true` est
refusé : une autorisation doit être auditable et nominative. Le `planId` est
déterministe (`sha256` de la nature, du prompt et du routage), donc reproductible.

Détails d'exécution : parallélisme borné à 3, `AbortSignal` + délai par appel,
un fournisseur en échec n'entraîne pas les autres, une réponse vide compte comme
un échec, le vérificateur ne peut jamais être un producteur, et chaque appel —
réussi ou non — alimente le compteur (un échec reste un appel, donc le taux
d'erreur ne peut pas être flatté).

Limites de dépense : comparaison **par devise**, jamais de conversion. Un budget en
EUR ne peut pas être consommé par une dépense en USD.

## Adaptateurs (`lib/ai/providers/adapters.js`)

Le routage exige un adaptateur écrit pour la forme d'API du fournisseur. Chaque
adaptateur est une paire de fonctions pures (construire la requête, lire la
réponse), testée contre la forme documentée sans clé ni réseau.

| Forme                | Fournisseurs                                                                                                                            | État                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `openai_compatible`  | OpenAI, DeepSeek, Mistral, xAI, Groq, Together, Fireworks, OpenRouter, Alibaba, NVIDIA, Hugging Face, Perplexity, Azure, Meta (hébergé) | écrit                        |
| `google_gemini`      | Google                                                                                                                                  | écrit                        |
| `anthropic_messages` | Anthropic (`/v1/messages`, prompt système en champ racine)                                                                              | écrit                        |
| `cohere_chat`        | Cohere (`/v1/chat`, `chat_history`)                                                                                                     | écrit                        |
| `aws_sigv4`          | Bedrock                                                                                                                                 | **non écrit** → non routable |
| `cloudflare_ai`      | Cloudflare Workers AI                                                                                                                   | **non écrit** → non routable |

La clé n'est jamais intégrée à la requête produite par un adaptateur : la valeur
est `<injected>` et le transport l'ajoute. Un test l'impose.

Un fournisseur configuré dont la forme n'a pas d'adaptateur produit désormais un
blocage `CONNECTOR_NOT_IMPLEMENTED` dans le plan, même avant toute sonde : sans
cela l'opérateur ne voyait que « aucun fournisseur connecté » et n'apprenait jamais
qu'un adaptateur restait à écrire.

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
`tests/ai-control-center.test.js` (parité FR/EN/AR incluse),
`tests/ai-adapters.test.js`, `tests/ai-execute.test.js`, `tests/ai-auth.test.js`,
`tests/ai-profile.test.js`, `tests/ai-run.test.js` (ce dernier prouve la chaîne sur
un vrai serveur HTTP, pas sur un `fetch` simulé).

La console est dans le gate accessibilité `tests/e2e/a11y.spec.js` (bureau +
mobile).

## Ce qui reste hors périmètre

- **Aucune inférence** n'est déclenchée par cette console : elle lit, sonde et
  planifie. L'exécuteur existe et est testé, mais aucun appelant n'est câblé sur un
  vrai fournisseur — c'est ce qui empêche aujourd'hui toute dépense. Le chat
  produit reste `app/api/chat` → Worker.
- **Aucun historique** n'est persisté (`historyPersisted: false`) : il exige une
  base de données, non garantie sur ce déploiement.
- **Astra 6.3** : identité technique à déclarer par le propriétaire
  (`ASTRA_BASE_URL`, `ASTRA_MODEL`, `ASTRA_AUTH_STYLE`). Le mécanisme de
  déclaration et sa vérification existent et sont prouvés ; seule la valeur reste
  à fournir.
- **Connecteurs Bedrock et Cloudflare** : non écrits (SigV4, endpoint de compte),
  donc non routables et affichés comme tels. Anthropic et Cohere sont écrits mais
  **non vérifiés en direct** (aucune clé) : ils passent `connected` uniquement
  après une sonde réussie.
