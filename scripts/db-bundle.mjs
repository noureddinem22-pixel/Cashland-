#!/usr/bin/env node
// Emit one SQL file the owner can paste into the Supabase SQL editor.
//
// `db:doctor --apply` needs a connection string. When the operator has no local
// tooling — or the database is only reachable from the dashboard — the bundle is
// the shortest path from "the tables are missing" to a working deployment.
// Every migration is idempotent, so the bundle can be run twice.

import { readdir, readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";

const MIGRATIONS_DIR = new URL("../db/migrations/", import.meta.url);

// AI Core lives in an isolated preview database and is never applied to
// production: `db:doctor` already skips these two by default.
const DEFAULT_SKIP = ["0001", "0004"];

async function main() {
  const { values } = parseArgs({
    options: {
      out: { type: "string" },
      skip: { type: "string", default: DEFAULT_SKIP.join(",") },
      all: { type: "boolean", default: false },
    },
  });

  const skip = values.all
    ? []
    : values.skip
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean);

  const names = (await readdir(MIGRATIONS_DIR))
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .filter((name) => !skip.some((prefix) => name.startsWith(prefix)));

  if (names.length === 0) {
    console.error("db:bundle : aucune migration à inclure.");
    process.exitCode = 1;
    return;
  }

  const parts = [
    "-- DAHKA — bundle de migrations, généré par `npm run db:bundle`.",
    "-- À coller dans l'éditeur SQL Supabase, puis « Run ». Chaque migration est",
    "-- idempotente : le bundle peut être exécuté deux fois sans erreur.",
    `-- ${names.length} migration(s) : ${names.join(", ")}`,
    "",
  ];

  // Same state table `db:doctor --apply` writes, so the paste is equivalent to a
  // real apply: the doctor then reports the truth instead of asking again.
  parts.push(
    "create table if not exists public.dahka_migration_state (",
    "  name text primary key,",
    "  applied_at timestamptz not null default now()",
    ");",
    "",
  );

  for (const name of names) {
    const sql = await readFile(new URL(name, MIGRATIONS_DIR), "utf8");
    parts.push(
      `-- >>> ${name}`,
      sql.trimEnd(),
      `insert into public.dahka_migration_state (name) values ('${name}') on conflict (name) do nothing;`,
      "",
    );
  }

  const bundle = `${parts.join("\n")}\n`;
  if (values.out) {
    await writeFile(values.out, bundle, "utf8");
    console.log(`${names.length} migration(s) → ${values.out}`);
  } else {
    process.stdout.write(bundle);
  }
}

await main();
