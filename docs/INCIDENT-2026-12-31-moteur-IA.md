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
