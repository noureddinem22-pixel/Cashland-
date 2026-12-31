# Récupération d'accès

Un abonné qui vide ses cookies ou change d'appareil perdait son accès sans autre
issue que le support. Ce parcours le restaure seul, pour les abonnements vendus
par le fournisseur de paiement.

## Parcours

1. `POST /api/billing/recover` avec `{ "email": "..." }`.
   - Même réponse (`{ "status": "accepted" }`) que l'adresse existe ou non :
     aucun énumération de comptes.
   - Un jeton de 32 octets est créé ; seule son empreinte SHA-256 est stockée.
   - Un e-mail part vers l'adresse du client avec un lien valable 30 minutes.
   - Un nouveau envoi dans les 5 minutes est ignoré (anti-bombardement) et
     invalide le lien précédent non utilisé.
2. `GET /api/billing/recover/verify?token=...`
   - Le jeton est consommé en une seule instruction SQL : deux clics simultanés
     ne peuvent pas réussir tous les deux.
   - Le fournisseur reste la source de vérité : l'abonnement est relu chez lui,
     et l'offre doit correspondre à un identifiant de prix Pro configuré.
   - En cas de succès, le cookie d'entitlement est reposé et la personne est
     redirigée vers `/pricing?recovery=ok`.

## Issues possibles

`ok`, `invalid` (jeton inconnu, déjà utilisé ou expiré), `expired` (plus
d'abonnement actif), `manual` (licence émise à la main, ou fournisseur non
configuré), `unavailable` (comptes désactivés ou erreur d'infrastructure).

## Limite assumée

Les clés manuelles (`DAHKA2-...`) sont signées hors ligne : le serveur ne peut
pas en réémettre une. L'e-mail le dit explicitement et renvoie vers le support
avec la référence de commande. Ne pas annoncer une récupération automatique
pour ces licences.

## Configuration

`ACCOUNTS_ENABLED=true`, `DATABASE_URL`, `EMAILS_ENABLED=true`,
`EMAIL_WEBHOOK_URL`, `EMAIL_FROM`, `SITE_URL` (ou `BILLING_SITE_URL`), plus un
fournisseur prêt pour restaurer un abonnement. Sans ces valeurs, la route répond
`RECOVERY_NOT_CONFIGURED` et la page propose le contact direct.

## Tests

`tests/accounts-recovery.test.js` (jetons, e-mail, anti-énumération, parcours),
`tests/integration/access-recovery.test.js` (usage unique, expiration,
invalidation, cascade) — ce dernier exige un PostgreSQL réel.
