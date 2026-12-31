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

    const migrations = await Promise.all([
      readFile(
        new URL("../../db/migrations/0002_billing_accounts.sql", import.meta.url),
        "utf8",
      ),
      readFile(
        new URL("../../db/migrations/0003_invoice_ledger.sql", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../../db/migrations/0005_refunds.sql", import.meta.url), "utf8"),
      readFile(
        new URL("../../db/migrations/0006_subscription_event_order.sql", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../../db/migrations/0007_dunning.sql", import.meta.url), "utf8"),
      readFile(
        new URL("../../db/migrations/0008_access_recovery.sql", import.meta.url),
        "utf8",
      ),
    ]);

    // Everything runs in a rolled-back transaction, so the target database is
    // never left modified, even when it is not dedicated to tests.
    await client.query("begin");
    t.after(async () => {
      await client.query("rollback").catch(() => {});
    });

    for (const migration of migrations) {
      await client.query(migration);
      await client.query(migration);
    }

    const tables = await client.query(
      `select tablename, rowsecurity
         from pg_tables
        where schemaname = 'dahka_billing'
        order by tablename`,
    );

    assert.deepEqual(
      tables.rows.map((row) => row.tablename),
      [
        "customers",
        "invoice_counters",
        "invoice_ledger",
        "license_keys",
        "recovery_tokens",
        "refunds",
        "subscriptions",
        "webhook_events",
      ],
    );
    assert.ok(tables.rows.every((row) => row.rowsecurity === true));

    const trigger = await client.query(
      `select tgname
         from pg_trigger
        where tgrelid = 'dahka_billing.invoice_ledger'::regclass
          and not tgisinternal`,
    );
    assert.deepEqual(
      trigger.rows.map((row) => row.tgname),
      ["invoice_ledger_append_only"],
    );

    const eventOrder = await client.query(
      `select column_name
         from information_schema.columns
        where table_schema = 'dahka_billing'
          and table_name = 'subscriptions'
          and column_name = 'last_event_at'`,
    );
    assert.equal(eventOrder.rowCount, 1);

    const dunning = await client.query(
      `select 1
         from information_schema.columns
        where table_schema = 'dahka_billing'
          and table_name = 'subscriptions'
          and column_name = 'last_dunning_at'`,
    );
    assert.equal(dunning.rowCount, 1);
  },
);
