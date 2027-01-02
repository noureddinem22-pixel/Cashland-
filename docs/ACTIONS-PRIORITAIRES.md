# Actions prioritaires — 2 janvier 2027

Ce fichier ne liste que ce que le code ne peut pas faire : des clés, une base et un
compte marchand. Chaque action porte sa preuve d'acceptation, pour qu'aucune ne soit
déclarée faite sans mesure. L'état de départ, mesuré le 02/01/2027 à 08:10 UTC sur
`https://dahka-chatbot-repaired.vercel.app` (commit `ace6a1e`), est en bas.

## 1. Moteur IA — ticket #260 ouvert, il se ferme tout seul

Cause mesurée : `POST <worker>/api/chat` répond 503 en 0,16 s alors que le `/health`
du Worker déclare `aiBinding: configured`. C'est un quota Workers AI épuisé ou un
modèle retiré, pas un défaut de ce dépôt.

Deux façons de rendre la parole au chat, dans cet ordre de coût :

1. **Clé de secours (immédiat, sans toucher au Worker)** — Vercel → Settings →
   Environment Variables → `AI_GATEWAY_GOOGLE_API_KEY` (clé Google AI Studio),
   puis redéployer. `lib/ai/chat-fallback.js` prend le relais dès que le Worker
   échoue ; la réponse porte `degraded: true` et `X-Engine-Fallback: google`.
2. **Quota Workers AI** — attendre la réinitialisation, ou passer le compte
   Cloudflare sur un plan payant.

Preuve d'acceptation : `npm run verify:prod -- --chat` doit passer ses quatre
contrôles `chat`. Une réponse `degraded: true` reste un **échec** : le visiteur
garde une réponse utile, l'opérateur garde un voyant rouge. Le ticket #260 se ferme
automatiquement au premier passage vert de `engine-watch`.

## 2. Base de données — ticket #257 ouvert

`subsystems.database` répond `reachable: false` (`DATABASE_TIMEOUT`, `sqlState: null`
après un `XX000`). Comptes, registre de factures, funnel et métrage de l'API payante
sont fermés par conception tant que la base ne répond pas ; le chat, `/pricing`,
les leads et les licences manuelles continuent de fonctionner.

À faire dans le dashboard Supabase : vérifier que le projet n'est pas **suspendu**
(plan gratuit, inactivité) et le restaurer. Rien à déployer ensuite.

Preuve d'acceptation :

```bash
curl -s "https://dahka-chatbot-repaired.vercel.app/api/health?db=1" | grep -o '"reachable":[a-z]*'
npm run db:doctor            # doit répondre « à jour » ; sinon --apply --skip 0001,0004
```

## 3. Encaissement en ligne — `billingEnabled: false`

La licence manuelle fonctionne aujourd'hui (les six `LEGAL_*` sont posées en
production) : un visiteur commande, vous encaissez, `npm run license:issue -- --invoice`
émet la clé. C'est un chemin valide, mais il ne passe pas à l'échelle.

Pour ouvrir Stripe ou Polar :

```bash
npm run billing:rollout -- --provider polar --apply   # token fournisseur requis
npm run billing:preflight -- --check-provider         # chaque prix doit correspondre au catalogue
```

Puis `BILLING_ENABLED=true` dans Vercel. Sans prestataire configuré depuis un pays
supporté, ne pas l'activer : `/pricing` afficherait un bouton mort.

Preuve d'acceptation : `GET /api/health` → `capabilities.billingEnabled: true`, et
`npm run pricing:coverage -- --currencies eur,usd --provider polar` sans ligne
« clé inutilisable ».

## 4. Deux variables qui rapportent sans développement

| Variable | Effet | Pourquoi c'est rentable |
| --- | --- | --- |
| `BILLING_WHATSAPP_NUMBER` | bouton `wa.me` sur `/pricing` et `/services` | canal dominant en Algérie ; le `mailto:` seul échoue souvent sur mobile |
| `EMAILS_ENABLED=true` + `EMAIL_WEBHOOK_URL` + `EMAIL_FROM` | accueil, relance impayés, winback | protège le MRR existant à coût quasi nul |

## État mesuré le 02/01/2027 à 08:10 UTC (commit `ace6a1e`)

- `/api/health` : `ok`, `ready: true`, `legalConfigured: true`, `manualReady: true`,
  `billingEnabled: false`, `meteringBackend: postgres`, `database.reachable: false`.
- `/api/health?engine=1` : `inference: degraded` (le modèle mesuré ne répond pas).
- `/pricing` : HTTP 200, 34 devises avec leur prix local ; chat en mode réduit qui
  cite le vrai prix (9,99 €/mois, 99,00 €/an, facturé en EUR).
- `npm run verify:prod -- --chat` : tout passe sauf les 4 contrôles chat (mode
  réduit) et 1 avertissement base.
- Revenu prouvé : **0**. Aucune vente enregistrée.

## Ce que réclame un objectif à 1 000 000 €/an

`npm run revenue:path -- --target 1000000` : 3 536 abonnements annuels, 1 252
mensuels, 63 contrats Business et 979 prestations, soit **4 788 clients** donc
**478 800 visiteurs** à 1 % de conversion — 304 mois au trafic actuel de 3 000
visites par mois. Le produit est réparé ; le goulot est le trafic et
l'encaissement 24/7, dans cet ordre.
