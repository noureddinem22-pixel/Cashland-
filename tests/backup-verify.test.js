import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import pg from "pg";
import {
  adminConfig,
  compareTableCounts,
  discreteConfig,
  quoteIdent,
  resolveDbConfig,
  targetDatabase,
  tempDatabaseName,
} from "../lib/backup/verify.js";

const { Client } = pg;
const script = fileURLToPath(new URL("../scripts/backup-verify.mjs", import.meta.url));

test("resolveDbConfig prefers DATABASE_URL and parses PG* otherwise", () => {
  assert.equal(resolveDbConfig({}), null);
  assert.deepEqual(
    resolveDbConfig({ DATABASE_URL: "postgres://user:pass@db.example:5432/demo" }),
    {
      connectionString: "postgres://user:pass@db.example:5432/demo",
    },
  );
  const parsed = resolveDbConfig({
    PGHOST: "db",
    PGPORT: "6543",
    PGUSER: "app",
    PGPASSWORD: "pw",
    PGDATABASE: "prod",
  });
  assert.deepEqual(parsed, {
    host: "db",
    port: 6543,
    user: "app",
    password: "pw",
    database: "prod",
  });
});

test("targetDatabase and discreteConfig unwrap a connection string", () => {
  const config = { connectionString: "postgres://user:pass@db.example:5432/mydb" };
  assert.equal(targetDatabase(config), "mydb");
  assert.deepEqual(discreteConfig(config), {
    host: "db.example",
    port: "5432",
    user: "user",
    password: "pass",
    database: "mydb",
  });
  assert.deepEqual(
    adminConfig(config).connectionString,
    "postgres://user:pass@db.example:5432/postgres",
  );
});

test("tempDatabaseName is deterministic and safe", () => {
  assert.equal(
    tempDatabaseName("dahka", Date.UTC(2026, 11, 19, 9, 12, 0)),
    "dahka_restore_20261219091200",
  );
});

test("quoteIdent doubles embedded quotes", () => {
  assert.equal(quoteIdent('we"ird'), '"we""ird"');
});

test("compareTableCounts reports mismatches, missing and extra tables", () => {
  const ok = compareTableCounts(
    [
      { table: "dahka.tasks", count: 3 },
      { table: "dahka_billing.invoice_ledger", count: 1 },
    ],
    [
      { table: "dahka.tasks", count: 3 },
      { table: "dahka_billing.invoice_ledger", count: 1 },
    ],
  );
  assert.equal(ok.ok, true);

  const broken = compareTableCounts(
    [
      { table: "dahka.tasks", count: 3 },
      { table: "dahka.projects", count: 2 },
    ],
    [
      { table: "dahka.tasks", count: 4 },
      { table: "dahka.extra", count: 1 },
    ],
  );
  assert.equal(broken.ok, false);
  assert.deepEqual(broken.mismatched, [{ table: "dahka.tasks", source: 3, restored: 4 }]);
  assert.deepEqual(broken.missing, ["dahka.projects"]);
  assert.deepEqual(broken.extra, ["dahka.extra"]);
});

const CONFIG = resolveDbConfig(process.env);

test(
  "the restore drill recreates every table and row count",
  { skip: !CONFIG ? "DATABASE_URL or PG* variables are not set" : false },
  async () => {
    const fixtureDb = `dahka_backup_fixture_${Date.now()}`;
    const admin = new Client(adminConfig(CONFIG));
    await admin.connect();
    try {
      await admin.query(`create database ${quoteIdent(fixtureDb)}`);
      const fixture = new Client({
        ...discreteConfig(CONFIG),
        port: Number(discreteConfig(CONFIG).port),
        database: fixtureDb,
      });
      await fixture.connect();
      try {
        await fixture.query("create schema dahka");
        await fixture.query(
          "create table dahka.tasks (id serial primary key, title text not null)",
        );
        await fixture.query("insert into dahka.tasks (title) values ('a'), ('b'), ('c')");
      } finally {
        await fixture.end();
      }

      const discrete = discreteConfig(CONFIG);
      const env = {
        ...process.env,
        PGHOST: discrete.host,
        PGPORT: discrete.port,
        PGUSER: discrete.user,
        PGPASSWORD: discrete.password,
        PGDATABASE: fixtureDb,
      };
      delete env.DATABASE_URL;
      const output = execFileSync(process.execPath, [script], {
        env,
        encoding: "utf8",
      });
      assert.match(
        output,
        /RESTORE VERIFIED: every table row count matches the source\./,
      );
    } finally {
      await admin
        .query(`drop database if exists ${quoteIdent(fixtureDb)} with (force)`)
        .catch(() => {});
      await admin.end();
    }
  },
);
