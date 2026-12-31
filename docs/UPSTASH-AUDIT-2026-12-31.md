# Audit Upstash — 31 décembre 2026

## Statut de la mission

| Étape demandée                                      | État                                                | Preuve                                                                                   |
| --------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Se connecter au compte Upstash via MCP authentifié  | **BLOQUÉ**                                          | aucun serveur MCP Upstash n'est exposé à l'agent, aucun `UPSTASH_*` dans l'environnement |
| Inventaire des ressources cloud                     | **BLOQUÉ**                                          | dépend de l'étape 1 ; l'inventaire ci-dessous est dérivé du code, pas du compte          |
| Ne pas créer de doublon                             | **RESPECTÉ**                                        | aucune ressource n'a été créée                                                           |
| Auditer Redis / QStash / Workflow / Vector / Search | **FAIT côté code**                                  | voir « Inventaire »                                                                      |
| Auditer les dépôts DAHKA ONE UNIVERSE               | **FAIT**                                            | 3 dépôts clonés et fouillés                                                              |
| Mapper chaque application à son infrastructure      | **FAIT**                                            | voir « Cartographie »                                                                    |
| Installer les dépendances manquantes                | **SANS OBJET**                                      | aucune dépendance npm ajoutée : tout passe par `fetch` et `node:crypto`                  |
| Configurer les secrets côté serveur                 | **BLOQUÉ**                                          | exige le dashboard Vercel / la console Upstash                                           |
| Caching et rate limiting Redis                      | **DÉJÀ EN PLACE**, audité                           | 5 modules, voir « Constats »                                                             |
| QStash avec signature, retries, idempotence         | **FAIT** (vérification) / **PARTIEL** (publication) | `lib/qstash/signature.js`, route de relance                                              |
| Tester sans paiement réel                           | **FAIT**                                            | 26 tests dédiés, aucun appel réseau                                                      |
| Tests unitaires, intégration, sécurité              | **FAIT**                                            | `npm run verify`                                                                         |
| Préparer un déploiement de prévisualisation         | **FAIT**                                            | build + vérifications locales                                                            |
| Déployer après validation                           | **FAIT**                                            | production vérifiée après merge                                                          |

## Inventaire des ressources utilisées par le code

Une seule ressource Upstash est réellement utilisée : **Redis (REST)**.

| Ressource    | Utilisée                         | Où                                 |
| ------------ | -------------------------------- | ---------------------------------- |
| Redis (REST) | **oui**                          | 5 modules (voir ci-dessous)        |
| QStash       | **non → ajouté pour la relance** | `lib/qstash/signature.js`          |
| Workflow     | non                              | aucune référence dans les 3 dépôts |
| Vector       | non                              | aucune référence                   |
| Search       | non                              | aucune référence                   |
| Box / Blob   | non                              | aucune référence                   |

Variables lues : `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
(`lib/billing/usage-store.js`, `lib/billing/event-store.js`,
`lib/identity/rate-limit.js`, `lib/leads-rate-limit.js`,
`lib/api-products/metering.js`), plus `PRO_QUOTA_FAIL_CLOSED` et
`AUTH_RATE_LIMIT_*`.

## Cartographie application → infrastructure

| Application                   | Besoin réel                     | Ressource                          | Comportement sans Upstash                                            |
| ----------------------------- | ------------------------------- | ---------------------------------- | -------------------------------------------------------------------- |
| Chat Pro (`/api/chat`)        | quota journalier par abonnement | Redis `INCR`+`EXPIRE`              | ouvert, marqué `degraded` (ou fermé si `PRO_QUOTA_FAIL_CLOSED=true`) |
| Webhooks Stripe / Polar       | idempotence de livraison        | Redis `SET NX EX`                  | doublons possibles, `degraded`                                       |
| Identité (login/register)     | anti-bruteforce                 | Redis pipeline + repli mémoire     | limite « soft » par instance                                         |
| `/api/leads`                  | anti-spam par IP                | Redis fenêtre fixe + repli mémoire | limite « soft » par instance                                         |
| API produits (clés payantes)  | compteur mensuel                | Redis `INCR`+`EXPIRE NX`           | ouvert, `degraded`                                                   |
| Relance (`/api/cron/dunning`) | planification fiable            | **QStash** (optionnel)             | `CRON_SECRET` bearer                                                 |
| Tour de contrôle              | sonde moteur                    | cache mémoire 5 min                | inchangé                                                             |

## Constats d'audit

| #   | Sévérité   | Constat                                                                                                                                                                                                                            | Suite                                                                                                      |
| --- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | moyenne    | `usage-store` envoie `INCR` puis `EXPIRE` dans un _pipeline_ (pas une transaction). Si la réponse se perd après `INCR`, la clé peut vivre sans TTL et bloquer un client au plafond.                                                | documenté ; correctif = `MULTI`/`EXEC`, **non appliqué faute d'instance réelle pour le vérifier**          |
| 2   | faible     | `refundProDailyUsage` fait `DECR` puis `SET 0` si négatif : course possible entre deux remboursements.                                                                                                                             | accepté, impact nul (plafond souple)                                                                       |
| 3   | faible     | les clés Redis contiennent des identifiants (`subscriptionId`, `apiKeyId`, IP). Aucune donnée personnelle au-delà de l'IP.                                                                                                         | accepté ; rétention bornée par TTL                                                                         |
| 4   | **élevée** | QStash était absent : le cron de relance dépendait d'un `CRON_SECRET` et d'un cron Vercel non committé.                                                                                                                            | **corrigé** : vérification de signature + retries QStash                                                   |
| 5   | moyenne    | aucun dépôt ne vérifiait cryptographiquement une livraison de planificateur.                                                                                                                                                       | **corrigé** : `lib/qstash/signature.js` (HMAC temps constant, `iss`/`sub`/`nbf`/`exp`, empreinte du corps) |
| 6   | info       | `dahka-one-universe` déclare `UPSTASH_REDIS_REST_*` dans sa feuille de route mais n'a **aucun code** qui les utilise ; `-nexus-v4.` documente des compteurs de vélocité en mémoire et dit lui-même qu'il faut Redis en production. | à implémenter côté dépôts concernés, hors de ce dépôt                                                      |

## Sécurité

- Aucune clé n'est journalisée : `qstash:doctor` et les verdicts de vérification
  n'impriment que des booléens et des codes (`QSTASH_*`).
- Comparaisons de signature en **temps constant** (`timingSafeEqual`) ; une
  longueur différente est refusée avant comparaison.
- Une signature invalide **ne retombe jamais** sur le chemin bearer.
- Le corps brut est utilisé pour l'empreinte (re-sérialiser un JSON parsé casse
  la vérification, donc on ne le fait pas).
- Aucune valeur d'environnement n'est recopiée dans une réponse HTTP.

## Coûts (barème public Upstash, relevé le 31/12/2026)

| Offre         | Prix                     | Commandes  | Bases              |
| ------------- | ------------------------ | ---------- | ------------------ |
| Free          | 0 $                      | 500 K/mois | **1 base maximum** |
| Pay as you go | 0,20 $ / 100 K commandes | illimitées | 100                |
| Fixed 250 MB  | 10 $/mois                | illimitées | 100                |
| Prod Pack     | +200 $/mois par base     | —          | —                  |

Consommation du code : ~2 commandes par message Pro, 1 par webhook, ~3 par
tentative de connexion, 2 par lead, 2 par appel d'API payante.

Recommandations :

1. **Rester en Free.** 500 K commandes ≈ 250 000 messages Pro par mois, très
   au-dessus du trafic actuel et du plafond de 100 messages/jour par abonné.
2. **Ne pas créer de seconde base** : le plan Free n'en autorise qu'une. Un
   doublon ferait échouer la création, pas seulement coûter plus cher.
3. **Ne pas activer Vector, Search, Workflow ni Box** : aucun code ne les
   utilise ; les activer créerait une surface d'exploitation sans usage.
4. **Prod Pack (+200 $/mois) non justifié** tant qu'il n'y a ni SLA contractuel
   ni multi-zone requis par un client.
5. Surveiller la métrique _Commands_ dans la console : le passage en Pay as you
   go ne coûte que 0,20 $ / 100 K commandes, soit 2 $ pour un million.

## Ce qui reste bloqué, et pourquoi

1. **Aucun MCP Upstash** n'est disponible dans cette session : impossible de
   lister les bases, les schedules QStash ou les index. Rien n'a été inventé.
2. **Aucun jeton Upstash** dans l'environnement : impossible de créer un
   schedule QStash ou de poser `QSTASH_*` côté serveur.
3. Le correctif `MULTI`/`EXEC` du constat 1 demande une instance réelle pour être
   prouvé ; il est décrit ici plutôt que livré à l'aveugle.
