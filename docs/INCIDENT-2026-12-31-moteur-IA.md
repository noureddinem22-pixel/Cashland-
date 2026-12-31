# Incident du 31 décembre 2026 — moteur IA indisponible

## Symptôme

`POST /api/chat` renvoie HTTP 503 `UPSTREAM_UNAVAILABLE` en production.
`verify:prod` sans `--chat` affichait 51/51 : le controlle ne couvrait pas le
moteur. C'est le défaut de verification, pas la panne elle-même, qui a laissé
l'incident invisible.

## Diagnostic (preuves)

| Sonde                                 | Résultat                     | Conclusion                               |
| ------------------------------------- | ---------------------------- | ---------------------------------------- |
| `GET worker/`                         | 200 HTML                     | le Worker est déployé                    |
| `GET worker/health`                   | 200, `aiBinding: configured` | le binding IA est déclaré                |
| `POST worker/api/chat` corps vide     | 400 « Message invalide »     | la validation et le routage fonctionnent |
| `POST worker/api/chat` message valide | 503                          | **seul l'appel Workers AI échoue**       |

Le Worker n'est donc ni suprimé ni mal routé : son appel au modéle
(`@cf/qwen/qwen3.8-27b`) revient en erreur. Cause la plus probable : quotta
Workers AI du plan gratuit épuisé (les néurones se réinitialisent à minuit UTC),
ou modéle retiré / renommé côté Cloudflare.

## Ce que le dépôt ne peut pas faire

La source du Worker `dahka-chatbot-ai-live` n'est pas dans ce dépôt (elle vit
dans le compte Cloudflare) et aucun jeton Cloudflare n'est disponible ici. Aucun
correctif ne peut être déployé depuis le code.

## Actions propiétaires (dans l'ordre)

1. Tableau de bord Cloudflare → Workes AI → consomer la quotta du jour.
   Si épuisée : atendre la réinitialisation UTC ou passer au plan payant.
2. Vérifier que `@cf/qwen/qwen3.8-27b` existe encore ; sinon remplacer l'ID du
   modéle dans le Worker et redéployer.
3. Relancer `npm run verify:prod` : le controlle `chat` doit repasser à 52/52.

## Correctif livré dans ce dépôt

`scripts/verify-production.mjs` : le round-trip chat est désormés actif par
défaut (`--no-chat` pour l'audit partiel), et l'échec nomme la cause
(`UPSTREAM_UNAVAILABLE` + renvoi vers le Worker). Un run vert ne peut plus
signifier « les prix sont bons et le produit est mort ».
