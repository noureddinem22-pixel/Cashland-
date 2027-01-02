#!/usr/bin/env node
// Which committed migrations are applied on the database the server really
// uses, and optionally apply the missing ones.
//
//   npm run db:doctor                     # report only
//   npm run db:doctor -- --apply          # apply pending migrations in order
//   npm run db:doctor -- --url postgres://… # another database
//   npm run db:doctor -- --apply --skip 0001  # production: 0001 is CI/Preview only
//
// Reads DATABASE_URL, then POSTGRES_URL (same rule as the app). Never prints a
// connection string or a password.
import { readdir, readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import pg from "pg";
import { resolveDatabaseUrl } from "../lib/db/connection.js";
import { resolvePostgresSsl } from "../lib/leads-store.js";
import {
  missingMigrations,
  parseMigrations,
  relationsOf,
  renderReport,
} from "../lib/db/doctor.js";

const { Client } = pg;
const MIGRATIONS_DIR = new URL("../db/migrations/", import.meta.url);

async function loadMigrations() {
  const names = (await readdir(MIGRATIONS_DIR))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const files = await Promise.all(
    names.map(async (name) => ({
      name,
      sql: await readFile(new URL(name, MIGRATIONS_DIR), "utf8"),
    })),
  );
  return { files, migrations: parseMigrations(files) };
}

async function presentRelations(client, migrations) {
  const relations = [...new Set(migrations.flatMap((migration) => migration.relations))];
  const present = [];
  for (const relation of relations) {
    const { rows } = await client.query("select to_regclass($1) as found", [relation]);
    if (rows[0]?.found) present.push(relation);
  }
  return present;
}

async function recordedMigrations(client) {
  const { rows } = await client.query(
    "select to_regclass('public.dahka_migration_state') as found",
  );
  if (!rows[0]?.found) return [];
  const state = await client.query("select name from public.dahka_migration_state");
  return state.rows.map((row) => row.name);
}

async function ensureStateTable(client) {
  await client.query(
    `create table if not exists public.dahka_migration_state (
       name text primary key,
       applied_at timestamptz not null default now()
     )`,
  );
}

async function applyMigration(client, migration) {
  await client.query("begin");
  try {
    await client.query(migration.sql);
    await ensureStateTable(client);
    await client.query(
      "insert into public.dahka_migration_state (name) values ($1) on conflict (name) do nothing",
      [migration.name],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}

// AI Core runs on an isolated preview database; the repository forbids applying
// 0001/0004 to production. Reporting them as "missing" on a correctly configured
// production database made the doctor look broken forever, so they are skipped by
// default and named in the report instead of being hidden. `--all` includes them.
const AI_CORE = ["0001", "0004"];

const { values } = parseArgs({
  options: {
    apply: { type: "boolean", default: false },
    url: { type: "string" },
    only: { type: "string" },
    skip: { type: "string" },
    all: { type: "boolean", default: false },
  },
});

const resolved = resolveDatabaseUrl();
const connectionString = values.url || resolved.url;
const source = values.url ? "--url" : resolved.source;

if (!connectionString) {
  console.error(
    "Aucune base joignable : définir DATABASE_URL ou POSTGRES_URL, ou passer --url.",
  );
  process.exit(2);
}

function matches(value, list) {
  const wanted = (list || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return wanted.length === 0 ? null : wanted.some((item) => value.startsWith(item));
}

const defaultSkip =
  values.all || values.only || values.skip !== undefined ? "" : AI_CORE.join(",");

const loaded = await loadMigrations();
// 0001 creates the AI Core tenant runtime, which the repository forbids applying
// to production, and 0004 lives in the schema 0001 creates; on production use
// `--skip 0001,0004` so a run stays on the billing/identity schemas.
const migrations = loaded.migrations.filter((migration) => {
  const only = matches(migration.name, values.only);
  const skip = matches(migration.name, values.skip ?? defaultSkip);
  return (only === null || only) && !skip;
});
const files = loaded.files.filter((file) =>
  migrations.some((migration) => migration.name === file.name),
);
const byName = new Map(files.map((file) => [file.name, file]));
// One TLS policy for every PostgreSQL layer: the same decision the leads store
// and the accounts layer use. A second policy here made `db:doctor` unable to
// reach a database the application reaches fine (CA file, Supabase pooler
// compatibility, DATABASE_SSL=no-verify).
const tls = resolvePostgresSsl(process.env, connectionString);
const client = new Client({ connectionString: tls.connectionString, ssl: tls.ssl });

try {
  await client.connect();
  const version = await client.query("select version() as v");
  let present = await presentRelations(client, migrations);
  const recorded = await recordedMigrations(client);

  const pending = missingMigrations(migrations, present).filter(
    (item) => !recorded.includes(item.name),
  );
  // A migration that only alters columns creates no relation, so presence
  // cannot prove it; the state table is the only honest signal for those.
  const alterOnly = migrations
    .filter((migration) => migration.relations.length === 0)
    .filter((migration) => !recorded.includes(migration.name))
    .map((migration) => ({ name: migration.name, missing: ["aucune relation (ALTER)"] }));

  if (defaultSkip) {
    console.log(
      `AI Core (${AI_CORE.join(", ")}) : hors production, schéma isolé — ignorées (--all pour les inclure).`,
    );
  }
  console.log(
    renderReport({
      source,
      serverVersion: String(version.rows[0].v).split(" on ")[0],
      migrations,
      presentRelations: present,
      pending: [...pending, ...alterOnly],
    }),
  );

  if (values.apply) {
    const toApply = [...pending, ...alterOnly].filter((item) => byName.has(item.name));
    if (!toApply.length) {
      console.log("rien à appliquer.");
    }
    for (const item of toApply) {
      const file = byName.get(item.name);
      process.stdout.write(`application de ${file.name} … `);
      await applyMigration(client, { ...file, relations: relationsOf(file.sql) });
      console.log("ok");
    }
    const after = await presentRelations(client, migrations);
    const still = missingMigrations(migrations, after);
    console.log(`relations présentes après application: ${after.length}`);
    console.log(
      still.length
        ? `encore manquant: ${still.map((item) => item.name).join(", ")}`
        : "toutes les migrations sont appliquées.",
    );
  }
} catch (error) {
  console.error(`db:doctor a échoué: ${error.code || error.message}`);
  if (/does not support SSL/i.test(String(error.message))) {
    console.error(
      "Ce serveur n'accepte pas TLS : relancer avec DATABASE_SSL=disable.",
    );
  }
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
  // A pooled connection left open by a failed migration would keep the process
  // alive; the report is printed, so exit now with the real status.
  process.exit(process.exitCode || 0);
}
