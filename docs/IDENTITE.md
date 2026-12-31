# Identité DAHKA OS

Date : 2026-12-31. Statut : **construit et testé**, pas encore branché à une page
publique.

## Pourquoi cette couche

Avant ce lot, le produit n'avait aucun utilisateur : le cookie du navigateur
était le compte entier. On ne pouvait donc ni compter un siège, ni émettre une
clé d'API, ni nommer un collègue. Business promettait cinq sièges sans qu'une
notion de membre existe. Cette couche existe pour que ces promesses soient
vérifiables.

## Ce que fait le module

| Fichier                                    | Rôle                                                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `lib/identity/password.js`                 | scrypt (`node:crypto`), format auto-descriptif `scrypt$N$r$p$sel$empreinte`, re-hachage à la connexion |
| `lib/identity/tokens.js`                   | jetons de session et clés d'API, digest SHA-256, comparaison en temps constant                         |
| `lib/identity/policy.js`                   | validation e-mail / mot de passe / nom, sièges par offre, durées                                       |
| `lib/identity/session-cookie.js`           | cookie `dahka_session` HttpOnly, SameSite=Lax, Secure hors développement                               |
| `lib/identity/repository.js`               | SQL explicite, pool injecté, aucune valeur interpolée                                                  |
| `lib/identity/service.js`                  | orchestration pure : résultats `{ ok, status, code }`, jamais d'exception                              |
| `lib/identity/handlers.js`                 | couche HTTP : même origine, corps borné, `no-store`, codes stables                                     |
| `lib/identity/rate-limit.js`               | compteur Upstash partagé, repli mémoire, jamais bloquant                                               |
| `db/migrations/0009_identity_accounts.sql` | schéma `dahka_identity`, additif et idempotent                                                         |

## Endpoints

Tous répondent `Cache-Control: no-store`. Les POST refusent une origine
différente et un corps de plus de 8 Ko.

| Méthode    | Chemin                            | Rôle                                                 |
| ---------- | --------------------------------- | ---------------------------------------------------- |
| POST       | `/api/account/register`           | crée le compte, le propriétaire et une session (201) |
| POST       | `/api/account/login`              | ouvre une session, met à jour le dernier accès       |
| POST       | `/api/account/logout`             | révoque la session et efface le cookie               |
| GET        | `/api/account/session`            | renvoie l'utilisateur courant                        |
| GET / POST | `/api/account/api-keys`           | liste / crée une clé (affichée une seule fois)       |
| DELETE     | `/api/account/api-keys/<id>`      | révoque une clé                                      |
| GET        | `/api/account/members`            | membres et nombre de sièges                          |
| POST       | `/api/account/invitations`        | invite par e-mail (propriétaire seulement)           |
| POST       | `/api/account/invitations/accept` | consomme une invitation                              |

Sans `DATABASE_URL`, tout répond `ACCOUNTS_UNAVAILABLE` en 503 : la couche
échoue fermée plutôt que d'inventer un compte en mémoire.

## Décisions de sécurité

- **Aucun secret en clair en base.** Sessions, invitations et clés d'API ne
  stockent qu'un digest SHA-256 ; le mot de passe est un scrypt salé. Un dump de
  la base ne permet ni de rejouer une session, ni d'utiliser une clé.
- **Aucune énumération de comptes.** Un e-mail inconnu exécute le même calcul
  qu'un mot de passe faux et renvoie exactement la même réponse : `401
INVALID_CREDENTIALS`.
- **Le siège appartient au compte invitant.** Une invitation en attente consomme
  son siège jusqu'à expiration ; sinon une offre à un siège pourrait être promise
  à un nombre illimité de personnes.
- **Une clé d'API n'ouvre que ce qu'elle nomme.** `dk_live_<préfixe>_<secret>`,
  préfixe clair pour la recherche, digest pour la vérification. La clé complète
  n'apparaît qu'une fois, jamais dans une liste.
- **Limitation de débit sur les deux portes.** `AUTH_RATE_LIMIT_MAX` (défaut 10)
  par `AUTH_RATE_LIMIT_WINDOW_SECONDS` (défaut 300) et par client. Upstash quand
  il est configuré, sinon mémoire locale. Si Redis tombe, on retombe sur la
  mémoire : refuser tout le monde parce que Redis est absent serait pire.

## Quelle variable de connexion

`lib/db/connection.js` est la seule règle : `DATABASE_URL` d'abord, puis
`POSTGRES_URL` (le nom publié par l'intégration Postgres/Supabase de Vercel).
`isDatabaseConfigured()` sert au pool des comptes, au drapeau
`ACCOUNTS_ENABLED`, aux routes `/api/account/*`, au lien de plan à l'activation
et à `/api/health`. L'ordre permet de pointer l'application vers une autre base
sans toucher aux variables de l'intégration.

Sans cette règle, un déploiement qui a réellement une base (stockage des leads
configuré) annonçait `identity.storeConfigured: false` et fermait une API
vendable. `ACCOUNTS_ENABLED=true` reste obligatoire : la base seule n'ouvre pas
les comptes.

## Faux positif CodeQL assumé (`js/insufficient-password-hash`)

CodeQL signale `hashToken` (`lib/identity/tokens.js`) : un SHA-256 appliqué à une
valeur issue de `createApiKey`. La règle part du principe qu'on hache un mot de
passe humain, donc devinable, et qu'il faut une fonction lente (scrypt, argon2).

Ici ce n'est pas le cas :

- la clé est produite par `randomBytes(32)`, soit 256 bits d'entropie : il n'y a
  rien à deviner par force brute, même hors ligne ;
- la recherche d'une clé se fait par préfixe indexé, donc un SHA-256 suffit ;
- un hachage lent serait un défaut, pas une protection : il coûterait ~50 ms de
  CPU **par appel d'API** et offrirait un levier de déni de service à un appelant
  non authentifié qui devine un préfixe.

Les vrais mots de passe, eux, passent bien par `scrypt` (`lib/identity/password.js`)
et la comparaison des digests est en temps constant. C'est exactement la
distinction que la règle ne fait pas.

Décision : alerte à écarter dans l'interface GitHub (Security → Code scanning →
cet identifiant → Dismiss → « Won't fix ») avec le motif ci-dessus. Le jeton
automatisé du dépôt n'a pas la permission `security_events`, donc cet écarte ne
peut pas être fait par l'agent. Tant que l'alerte reste ouverte, le contrôle
`CodeQL` de la PR est rouge alors que le code est correct.

## Ce qui reste ouvert

- **Aucune page `/compte`.** La couche est une API testée ; le formulaire et le
  portail viendront après la décision d'offre.
- **Pas de lien avec la facturation.** `accounts.plan` vaut `free` à
  l'inscription ; la réconciliation avec un client fournisseur
  (`provider_customer_id`) reste à écrire, dans les deux sens.
- **Pas d'e-mail d'invitation.** Aucun transport n'est actif par défaut : la
  route renvoie `inviteUrl` et le propriétaire transmet le lien lui-même.
- **Pas de MFA, pas de réinitialisation de mot de passe.** À traiter avant
  d'exposer le formulaire publiquement.
- **Politique de mot de passe volontairement simple** (12 caractères, liste de
  refus courte, pas de composition imposée) : c'est un plancher, pas une preuve
  de robustesse.

## Tests

```bash
node --test tests/identity-*.test.js
npm run test:rls   # exécute tests/integration/identity-migration.test.js sur PostgreSQL
```

`tests/integration/identity-migration.test.js` applique la migration deux fois
sur une vraie base, vérifie la RLS des six tables, puis fait un aller-retour
complet : inscription, doublon, connexion, session, clé d'API, révocation,
invitation à double usage. Sans `DATABASE_URL`, il est ignoré avec une raison
explicite.
