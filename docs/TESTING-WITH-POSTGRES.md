# Running the database integration tests

Two suites are skipped by default because they need a PostgreSQL instance:

- `tests/integration/ai-core-rls.test.js` — applies the AI Core migration and proves
  tenant isolation with row-level security.
- `tests/integration/accounts-migration.test.js` — proves the billing accounts migration
  is idempotent and enables RLS.

They read `DATABASE_URL` (or `PG*` variables). When neither is set they skip instead of
failing, so `npm test` stays green on a machine without a database.

This procedure was executed on 2026-12-15 against PostgreSQL 17 and both suites passed.

## Local PostgreSQL (Debian/Ubuntu)

```bash
sudo apt-get update
sudo apt-get install -y postgresql postgresql-contrib
sudo pg_ctlcluster 17 main start
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';"
sudo -u postgres createdb dahka_test
```

## Run the integration suites

```bash
export DATABASE_URL="postgres://postgres:postgres@127.0.0.1:5432/dahka_test"  # example local password

# Individual suites
node --test tests/integration/ai-core-rls.test.js
node --test tests/integration/accounts-migration.test.js

# Or through the committed script
npm run test:rls
```

## Run the whole suite with the database enabled

```bash
export DATABASE_URL="postgres://postgres:postgres@127.0.0.1:5432/dahka_test"  # example local password
npm test
```

Expected: every test passes, with 0 failures and 0 skipped.

## Notes

- The RLS suite drops role `dahka_rls_app` at teardown. Do not point `DATABASE_URL` at a
  database whose objects belong to another role you still need, or drop that role first.
- These suites must target an isolated test database, never production. The AI Core
  migration is not meant for the production database.
- In CI, the Postgres-backed job is `ai-core-rls.yml`; the plain `chat-api-tests.yml` job
  runs the unit suite without a database.
