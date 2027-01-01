# Migrations SQL : ce qui est appliqué, et où

Le dépôt contient neuf migrations dans `db/migrations/`. Elles ne sont pas jouées
automatiquement : un déploiement Vercel peut donc servir du code qui attend un
schéma absent. La production a vécu exactement ce cas — base présente
(`POSTGRES_URL`), `dahka_identity.accounts` absente, chaque inscription répondant
`ACCOUNT_STORE_ERROR`.

`npm run db:doctor` répond à la seule question utile : quelles migrations sont
réellement appliquées sur la base que le serveur utilise ?

## Utilisation

```bash
npm run db:doctor                      # rapport seul, aucune écriture
npm run db:doctor -- --apply           # applique ce qui manque, dans l'ordre
npm run db:doctor -- --url postgres://…  # une autre base (jamais en argument public)
npm run db:doctor -- --only 0009       # une migration précise
npm run db:doctor -- --apply --skip 0001,0004
```

La chaîne de connexion vient de `lib/db/connection.js` : `DATABASE_URL` puis
`POSTGRES_URL`. Le script n'affiche jamais l'URL ni un mot de passe ; il dit
seulement de quelle variable elle vient.

## Production : ne pas tout appliquer

- `0001_ai_core_tenant_runtime.sql` cible une base de Preview ou de CI isolée.
  **Ne pas l'appliquer en production** (voir `AGENTS.md`).
- `0004_app_runs.sql` vit dans le schéma `dahka` créé par `0001` : elle échoue
  (`3F000`, schéma absent) si `0001` est sautée.

La commande de production est donc :

```bash
npm run db:doctor -- --apply --skip 0001,0004
```

Elle applique `0002`, `0003`, `0005`, `0006`, `0007`, `0008` et `0009`. Ces sept
fichiers sont additifs et idempotents (ils créent leurs schémas, utilisent
`if not exists` et ne suppriment aucune donnée).

## Comment le script décide

- Il lit chaque fichier et extrait les relations `create table` qu'il contient :
  la liste ne peut pas dériver des migrations puisque ce sont elles qui la
  produisent.
- Il interroge `to_regclass()` pour chaque relation attendue.
- Une migration en `ALTER` seul ne crée aucune relation : son application ne peut
  être prouvée que par la table d'état `public.dahka_migration_state`, alimentée
  par `--apply`. Une base migrée à la main avant l'existence de cette table sera
  donc annoncée comme « à appliquer » pour `0006` et `0007` — c'est sans danger,
  ces fichiers sont idempotents.

## Avant de vendre

1. `npm run db:doctor -- --apply --skip 0001,0004`
2. `ACCOUNTS_ENABLED=true` (dashboard Vercel) et `UPSTASH_REDIS_REST_*` pour le
   comptage d'API.
3. `/api/health` doit alors annoncer
   `subsystems.identity.storeConfigured: true`, `apiProducts.enabled: true` et
   `metering: "configured"`.
4. Vérifier une inscription réelle sur `/compte`, puis `npm run backup:verify`.

## 0012 — compteurs (`dahka_ops.counters`)

Crée le schéma `dahka_ops` et une table de compteurs à fenêtre fixe
(`key`, `value`, `expires_at`), RLS activée sans policy : seul le rôle serveur
lit et écrit. Elle sert de repli quand Upstash n'est pas configuré, pour que le
quota Pro et le métrage de l'API payante soient réellement appliqués. Sans cette
migration, les deux gardes dégradent ouvert et `/api/health` le montre
(`meteringBackend` retombe sur ce que la base répond).
