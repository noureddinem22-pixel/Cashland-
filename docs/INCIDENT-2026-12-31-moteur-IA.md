# Incident du 31 décembre 2026 — moteur IA indisponible

## Symptôme

`POST /api/chat` renvoie HTTP 503 `UPSTREAM_UNAVAILABLE` en production.
`verify:prod` sans `--chat` affichait 51/51 : le contrôle ne couvrait pas le
moteur. C'est le défaut de vérification, pas la panne elle-même, qui a laissé
l'incident invisible.

## Diagnostic (preuves)

| Sonde                                 | Résultat                     | Conclusion                               |
| ------------------------------------- | ---------------------------- | ---------------------------------------- |
| `GET worker/`                         | 200 HTML                     | le Worker est déployé                    |
| `GET worker/health`                   | 200, `aiBinding: configured` | le binding IA est déclaré                |
| `POST worker/api/chat` corps vide     | 400 « Message invalide »     | la validation et le routage fonctionnent |
| `POST worker/api/chat` message valide | 503 en ~0,24 s               | **seul l'appel Workers AI échoue**       |

Le Worker n'est donc ni supprimé ni mal routé : son appel au modèle
(`@cf/qwen/qwen3.8-27b`) revient en erreur. Cause la plus probable : quota
Workers AI du plan gratuit épuisé (les neurones se réinitialisent à minuit UTC),
ou modèle retiré / renommé côté Cloudflare.

## Ce que le dépôt ne peut pas faire

La source du Worker `dahka-chatbot-ai-live` n'est pas dans ce dépôt (elle vit
dans le compte Cloudflare) et aucun jeton Cloudflare n'est disponible ici. Aucun
correctif ne peut être déployé depuis le code.

## Actions propriétaire (dans l'ordre)

1. Tableau de bord Cloudflare → Workers AI → consommer le quota du jour.
   Si épuisé : attendre la réinitialisation UTC ou passer au plan payant.
2. Vérifier que `@cf/qwen/qwen3.8-27b` existe encore ; sinon remplacer l'ID du
   modèle dans le Worker et redéployer.
3. Relancer `npm run verify:prod` : le contrôle `chat` doit repasser au vert.

## Détection automatique (livrée)

Trois garde-fous empêchent désormais la panne de redevenir invisible :

- `npm run verify:prod` sonde le chat par défaut (`--no-chat` pour un audit
  partiel) et nomme la cause (`UPSTREAM_UNAVAILABLE` + renvoi vers le Worker).
- `GET /api/control-tower/supervision` fait un vrai aller-retour d'inférence
  (mis en cache 5 minutes) au lieu de recopier la déclaration `aiBinding` du
  Worker. Une déclaration seule vaut `degraded`, jamais `ok`.
- `.github/workflows/engine-watch.yml` sonde la production toutes les 30 minutes,
  ouvre un ticket « Moteur IA indisponible en production » avec la mesure, et le
  ferme seul quand le moteur répond de nouveau.

Un run vert ne peut donc plus signifier « les prix sont bons et le produit est
mort ».

## Récidive du 1er janvier 2027 — même signature

La panne est réapparue moins de 24 h plus tard, avec exactement la même
signature :

| Sonde                                      | Résultat                                                  |
| ------------------------------------------ | --------------------------------------------------------- |
| `POST worker/api/chat` (origine autorisée) | 503 « Service IA temporairement indisponible » en ~0,16 s |
| `POST worker/api/chat` (origine Vercel)    | 403 « Origine non autorisée » — l'allowlist fonctionne    |
| `GET /api/control-tower/supervision`       | `inference_engine: fail`, verdict `broken`                |

Une panne qui revient chaque jour à la même heure n'est pas un incident isolé :
c'est un quota qui s'épuise. Le diagnostic « transitoire » de la veille était
donc faux, et le correctif durable n'est pas d'attendre la réinitialisation UTC.

## Correctif durable livré : moteur de secours sur le chat public

`lib/ai/chat-fallback.js` branche le chat public sur la passerelle
multi-fournisseurs qui servait déjà l'AI Core. Quand le Worker répond une erreur
(et seulement dans ce cas), le relais répond avec le premier fournisseur
configuré autre que le Worker :

- réponse normale, `degraded: true` dans le JSON et `X-Engine-Fallback: <fournisseur>`
  dans les en-têtes, pour que la dégradation soit mesurable ;
- quota et remboursement Pro inchangés : un message n'est décompté que s'il
  obtient une réponse, et un échec total rembourse comme avant ;
- sans clé de secours configurée, le comportement reste identique (503
  `UPSTREAM_UNAVAILABLE`) : rien ne change silencieusement.

Action propriétaire, une seule variable : `AI_GATEWAY_GOOGLE_API_KEY` (modèle
`AI_GATEWAY_GOOGLE_MODEL`, par défaut `gemini-2.5-pro`) dans Vercel. Tant qu'elle
manque, le chat reste dépendant du quota Workers AI du jour.

## Faille de détection corrigée le 2 janvier 2027 — les garde-fous étaient verts

Le mode réduit a rendu les garde-fous muets. Ils avaient été écrits contre le
symptôme de la veille (HTTP 503) ; depuis `lib/ai/degraded-engine.js`, la même
panne répond **HTTP 200 avec du texte et `degraded: true`**. Quatre contrôles de
production acceptaient cette réponse comme saine :

| Contrôle                          | Ce qu'il testait      | Résultat pendant la panne |
| --------------------------------- | --------------------- | ------------------------- |
| `engine-watch.yml` (30 min)       | `200` + réponse non vide | vert — aucun ticket ouvert |
| `production-smoke.yml` (déploiement) | idem              | vert                      |
| `uptime-monitor.yml` (dispatch)   | idem                  | vert                      |
| `daily-report.yml` (quotidien)    | `status: ok` (déclaration) | vert                  |

Mesure du 2 janvier 2027 à 07:37 UTC, avant correctif :

- `POST /api/chat` → `200`, `degraded: true`, `x-engine-fallback: degraded-rules` ;
- `GET /api/health?engine=1` → `inference: degraded`, `code: INFERENCE_DEGRADED` ;
- `POST <worker>/api/chat` (origine autorisée) → `503` en 0,16 s.

Correctif livré (aucune modification du produit) :

- les trois sondes de chat rejettent `degraded === true` ;
- le rapport quotidien mesure `GET /api/health?engine=1` et exige
  `inference: verified` au lieu de croire `status: ok` ;
- le ticket ouvert par `engine-watch` dit explicitement « mode réduit » et ne se
  ferme que sur une réponse non dégradée ;
- `tests/reduced-mode-health-gates.test.js` encode l'invariant : un garde-fou de
  production ne peut plus accepter une réponse en mode réduit.

Un run vert ne signifie donc plus « les prix sont bons et le produit est mort ».
L'action propriétaire reste celle du correctif durable ci-dessus : une clé de
secours (`AI_GATEWAY_GOOGLE_API_KEY`) ou un quota Workers AI suffisant.
