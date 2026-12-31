# QStash — livraison signée du cron de relance

## Pourquoi

`GET /api/cron/dunning` était protégé par un seul secret partagé
(`CRON_SECRET`) et devait être déclenché par le cron Vercel, qui n'est pas
committé (sans secret, Vercel échoue chaque jour). QStash apporte trois choses
que le cron Vercel ne donne pas : réessais avec backoff, file d'attente en cas
d'échec, et **signature cryptographique** de chaque livraison.

## Contrat d'authentification

La route accepte deux appelants, jamais un troisième :

| Appelant      | Preuve                                                    | Comportement                          |
| ------------- | --------------------------------------------------------- | ------------------------------------- |
| Planificateur | `Authorization: Bearer $CRON_SECRET` (16 caractères min.) | inchangé                              |
| QStash        | en-tête `Upstash-Signature` (JWS HS256)                   | vérifié par `lib/qstash/signature.js` |

Règles :

- Le chemin QStash n'existe que si `QSTASH_CURRENT_SIGNING_KEY` (ou
  `QSTASH_NEXT_SIGNING_KEY`) est défini. Sans clé, un en-tête
  `Upstash-Signature` est ignoré et ne donne aucun droit.
- Une signature invalide renvoie 401 avec un code stable (`QSTASH_BAD_SIGNATURE`,
  `QSTASH_EXPIRED`, `QSTASH_WRONG_DESTINATION`, `QSTASH_BODY_MISMATCH`, …) et
  **ne retombe jamais** sur le chemin bearer, même si le porteur est valide.
- La clé courante est essayée avant la clé suivante : une rotation ne fait pas
  tomber les livraisons.
- `QSTASH_DESTINATION_URL` fixe l'URL attendue dans le claim `sub`. Sans elle,
  l'URL de la requête est utilisée (utile derrière un proxy).

## Vérification implémentée

`verifyQstashSignature()` suit la procédure manuelle d'Upstash :

1. découpe le JWT en `header.payload.signature` ;
2. recalcule HMAC-SHA256 sur `header.payload` et compare en temps constant ;
3. exige `alg: HS256`, `iss: "Upstash"`, `nbf <= maintenant <= exp` ;
4. exige `sub` égal à la destination ;
5. recalcule `base64url(sha256(corps brut))` et le compare au claim `body`.

Le corps brut est lu par `request.text()` : re-sérialiser un JSON parsé casserait
la comparaison.

## Idempotence

Le job est déjà idempotent par conception : il ne relance un abonnement `past_due`
que si `subscriptions.last_dunning_at` date de plus de 72 h, et le tampon n'est
posé qu'après un envoi réussi. Un réessai QStash ne peut donc pas doubler un
e-mail. Aucun état supplémentaire n'a été ajouté.

## Configuration (côté propriétaire)

1. Console QStash → _Signing Keys_ → copier la clé courante et la suivante.
2. Vercel → Variables : `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY`,
   éventuellement `QSTASH_DESTINATION_URL`.
3. Créer un schedule QStash `GET https://<domaine>/api/cron/dunning` (toutes les
   6 h) ; laisser `CRON_SECRET` en place n'a aucun effet de bord.
4. Vérifier : `npm run qstash:doctor`.

## Ce qui n'est pas fait, volontairement

- **Aucune publication QStash depuis le code.** Créer un schedule exige
  `QSTASH_TOKEN` et une décision d'exploitation (fréquence, fenêtre) ; aucun jeton
  n'est disponible ici. Le dépôt ne fabrique pas un planificateur qu'il ne peut
  pas tester.
- **Aucun appel réseau dans les tests** : les jetons sont signés localement avec
  `node:crypto`, comme le fait Upstash.
