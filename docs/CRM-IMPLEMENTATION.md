# DAHKA CRM — implémentation technique

**État : code préparé dans une branche isolée; non activé et non déployé en production.**

## Périmètre livré

- Migration additive `0004_revenue_crm.sql`.
- Tables tenant-scoped : entreprises, prospects, opportunités, activités et audit.
- RLS activée et forcée; chaque requête fixe le tenant dans une transaction.
- Accès API exclusivement serveur-à-serveur via `AI_CORE_INTERNAL_TOKEN`.
- Vérification d'appartenance `dahka.tenant_memberships` à chaque lecture/écriture.
- Rôle viewer en lecture; owner/admin/operator en écriture.
- Prospects importés en état `research`, consentement `unknown`, contact `false`.
- Tableau de bord API : prospects par étape, opportunités par étape et actions en retard.
- Montants stockés en unités monétaires mineures, devise explicite.
- Journal d'audit append-only.

## API

- `GET /api/crm?tenantId=<uuid>&actorSubject=<subject>`
- `POST /api/crm` avec `tenantId`, `actorSubject`, `companyName`, `title`, et champs de source facultatifs.

Les paramètres d'identité doivent provenir d'un fournisseur d'identité côté serveur. Ne jamais les accepter tels quels depuis le navigateur. Le bearer interne ne doit jamais être exposé au client.

`CRM_ENABLED=true` est requis, en plus de `DATABASE_URL` et `AI_CORE_INTERNAL_TOKEN`. Sans ces variables, l'API est fermée.

## Sécurité / limites

- Pas de route d'interface administrateur : aucun système d'authentification utilisateur/SSO n'est actuellement prouvé sur ce dépôt.
- Aucun envoi d'e-mail, SMS, devis, facture, paiement ou campagne marketing.
- `contact_allowed` reste faux lors de l'import. Un prospect de recherche n'est pas une personne ayant consenti à recevoir du marketing.
- Pas de chiffre d'affaires encaissé dans le KPI CRM : la table de factures existante est fournisseur-global et n'est pas encore reliée à un tenant CRM ni rapprochée d'un paiement.
- Pas de seed automatique des entreprises trouvées en ligne : importer une liste publique dans le CRM nécessite vérification humaine et base légale documentée.

## Activation contrôlée

1. Sauvegarder la base Preview dédiée.
2. Appliquer migration 0004 sur Preview seulement.
3. Vérifier que le rôle PostgreSQL utilisé par l'application est compatible avec FORCE ROW LEVEL SECURITY et que les tables de base tenant sont accessibles.
4. Configurer un tenant existant et un membre authentifié réel.
5. Exécuter tests unitaires et tests d'intégration RLS avec deux tenants.
6. Ajouter une authentification propriétaire réelle avant de construire l'interface web.
7. Vérifier sauvegarde/restauration et audit.
8. Activer `CRM_ENABLED=true` sur Preview uniquement.
9. Faire recette manuelle; production après approbation explicite.

## Tests

`node --test tests/crm-handlers.test.js`

Les tests d'intégration PostgreSQL restent requis pour prouver les politiques RLS et la migration.
