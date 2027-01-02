#!/usr/bin/env node
// Restore drill: dump the live database, restore it into a throwaway database,
// compare per-table row counts, then drop the throwaway database. Read-only on
// the source. Prints no connection string or password.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import pg from "pg";
import {
  adminConfig,
  clientConfig,
  compareTableCounts,
  discreteConfig,
  pgSslMode,
  quoteIdent,
  resolveDbConfig,
  targetDatabase,
  tempDatabaseName,
} from "../lib/backup/verify.js";

const { Client } = pg;

const { values } = parseArgs({
  options: {
    schemas: { type: "string" },
    keep: { type: "boolean", default: false },
  },
});

const schemas = (values.schemas || "")
  .split(",")
  .map((schema) => schema.trim())
  .filter(Boolean);

function resolvePgBinary(name) {
  if (process.env.PG_BIN) {
    const candidate = join(process.env.PG_BIN, name);
    if (existsSync(candidate)) return candidate;
  }
  try {
    const base = "/usr/lib/postgresql";
    const versions = readdirSync(base, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => join(base, entry.name, "bin", name))
      .sort()
      .reverse();
    const found = versions.find((candidate) => existsSync(candidate));
    if (found) return found;
  } catch {
    // fall through to PATH
  }
  return name;
}

async function listTableCounts(client, filter) {
  const clause = filter.length ? "and schemaname = any($1::text[])" : "";
  const tables = await client.query(
    `select schemaname, tablename
       from pg_tables
      where schemaname not in ('pg_catalog', 'information_schema')
        ${clause}
      order by 1, 2`,
    filter.length ? [filter] : [],
  );
  const rows = [];
  for (const table of tables.rows) {
    const result = await client.query(
      `select count(*)::bigint as count from ${quoteIdent(table.schemaname)}.${quoteIdent(table.tablename)}`,
    );
    rows.push({
      table: `${table.schemaname}.${table.tablename}`,
      count: Number(result.rows[0].count),
    });
  }
  return rows;
}

async function connect(config) {
  const client = new Client(config);
  await client.connect();
  return client;
}

async function main() {
  const config = resolveDbConfig();
  if (!config) {
    console.log("SKIPPED: DATABASE_URL or PG* is not set; nothing to verify.");
    return 0;
  }

  const sourceDb = targetDatabase(config);
  const restoreDb = tempDatabaseName(sourceDb);
  const workDir = mkdtempSync(join(tmpdir(), "dahka-restore-"));
  const dumpFile = join(workDir, `${sourceDb}.dump`);
  const discrete = discreteConfig(config);
  const sourceClient = clientConfig(config);
  const adminClient = clientConfig(adminConfig(config));
  const pgEnv = {
    ...process.env,
    PGPASSWORD: discrete.password,
    PGSSLMODE: pgSslMode(sourceClient?.ssl),
  };
  const pgDump = resolvePgBinary("pg_dump");
  const pgRestore = resolvePgBinary("pg_restore");

  let admin;
  let source;
  let restored;
  try {
    source = await connect(sourceClient);
    const sourceCounts = await listTableCounts(source, schemas);

    execFileSync(
      pgDump,
      [
        "--format=custom",
        "--no-owner",
        "--no-privileges",
        "--file",
        dumpFile,
        "--host",
        discrete.host,
        "--port",
        discrete.port,
        "--username",
        discrete.user,
        "--dbname",
        sourceDb,
      ],
      { env: pgEnv, stdio: ["ignore", "pipe", "pipe"] },
    );

    admin = await connect(adminClient);
    await admin.query(`create database ${quoteIdent(restoreDb)}`);

    execFileSync(
      pgRestore,
      [
        "--no-owner",
        "--no-privileges",
        "--host",
        discrete.host,
        "--port",
        discrete.port,
        "--username",
        discrete.user,
        "--dbname",
        restoreDb,
        dumpFile,
      ],
      { env: pgEnv, stdio: ["ignore", "pipe", "pipe"] },
    );

    restored = await connect(
      clientConfig({
        host: discrete.host,
        port: Number(discrete.port),
        user: discrete.user,
        password: discrete.password,
        database: restoreDb,
      }),
    );
    const restoredCounts = await listTableCounts(restored, schemas);
    const comparison = compareTableCounts(sourceCounts, restoredCounts);

    console.log(
      `Source ${sourceDb}: ${sourceCounts.length} table(s), ${sourceCounts.reduce((total, row) => total + row.count, 0)} row(s).`,
    );
    console.log(
      `Restored ${restoreDb}: ${restoredCounts.length} table(s), ${restoredCounts.reduce((total, row) => total + row.count, 0)} row(s).`,
    );

    if (!comparison.ok) {
      console.error("RESTORE MISMATCH");
      for (const table of comparison.missing)
        console.error(`  missing in restore: ${table}`);
      for (const table of comparison.extra) console.error(`  extra in restore: ${table}`);
      for (const row of comparison.mismatched) {
        console.error(
          `  count differs for ${row.table}: source=${row.source} restored=${row.restored}`,
        );
      }
      return 1;
    }

    console.log("RESTORE VERIFIED: every table row count matches the source.");
    return 0;
  } catch (error) {
    const message = error?.stderr?.toString().trim() || error?.message || String(error);
    console.error(`RESTORE DRILL FAILED: ${message.split("\n")[0]}`);
    return 1;
  } finally {
    if (restored) await restored.end().catch(() => {});
    if (source) await source.end().catch(() => {});
    if (admin) {
      if (!values.keep) {
        await admin
          .query(`drop database if exists ${quoteIdent(restoreDb)} with (force)`)
          .catch(async () => {
            await admin
              .query(`drop database if exists ${quoteIdent(restoreDb)}`)
              .catch(() => {});
          });
      }
      await admin.end().catch(() => {});
    }
    if (!values.keep) rmSync(workDir, { recursive: true, force: true });
    else console.log(`Kept restore database ${restoreDb} and dump in ${workDir}.`);
  }
}

process.exitCode = await main();
