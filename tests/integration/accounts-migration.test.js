import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import pg from "pg";

const { Client } = pg;

const CONFIG = (() => {
  if (process.env.DATABASE_URL) {
    return { connectionString: process.env.DATABASE_URL };
  }
  if (!process.env.PGHOST) return null;
  return {
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD || "",
    database: process.env.PGDATABASE || "dahka_test",
  };
})();

test(
  "billing accounts migration is idempotent and enables RLS",
  { skip: !CONFIG ? "DATABASE_URL or PG* variables are not set" : false },
  async (t) => {
    const client = new Client(CONFIG);
    await client.connect();
    t.after(async () => {
      await client.end();
    });

    const migration = await readFile(
      new URL("../../db/migrations/0002_billing_accounts.sql", import.meta.url),
      "utf8",
    );

    // Everything runs in a rolled-back transaction, so the target database is
    // never left modified, even when it is not dedicated to tests.
    await client.query("begin");
    t.after(async () => {
      await client.query("rollback").catch(() => {});
    });

    await client.query(migration);
    await client.query(migration);

    const tables = await client.query(
      `select tablename, rowsecurity
         from pg_tables
        where schemaname = 'dahka_billing'
        order by tablename`,
    );

    assert.deepEqual(
      tables.rows.map((row) => row.tablename),
      ["customers", "license_keys", "subscriptions", "webhook_events"],
    );
    assert.ok(tables.rows.every((row) => row.rowsecurity === true));
  },
);
