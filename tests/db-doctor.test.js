import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import {
  missingMigrations,
  parseMigrations,
  relationsOf,
  renderReport,
} from "../lib/db/doctor.js";

test("relations are read from the migrations themselves", () => {
  const sql = `
    create schema if not exists dahka_billing;
    create table if not exists dahka_billing.customers (id uuid);
    CREATE TABLE dahka_billing.subscriptions (id uuid);
    create index on dahka_billing.customers (id);
  `;
  assert.deepEqual(relationsOf(sql), [
    "dahka_billing.customers",
    "dahka_billing.subscriptions",
  ]);
});

test("an ALTER-only migration creates no relation", () => {
  assert.deepEqual(
    relationsOf("alter table dahka_billing.subscriptions add column x int"),
    [],
  );
});

test("the committed migrations are parsed in order", async () => {
  const dir = new URL("../db/migrations/", import.meta.url);
  const names = (await readdir(dir)).filter((name) => name.endsWith(".sql"));
  const files = await Promise.all(
    names.map(async (name) => ({
      name,
      sql: await readFile(new URL(name, dir), "utf8"),
    })),
  );
  const migrations = parseMigrations(files);
  assert.equal(migrations.length, names.length);
  assert.deepEqual(
    migrations.map((migration) => migration.name),
    [...names].sort(),
  );
  const identity = migrations.find((m) => m.name.startsWith("0009"));
  assert.ok(identity.relations.includes("dahka_identity.accounts"));
  const billing = migrations.find((m) => m.name.startsWith("0002"));
  assert.ok(billing.relations.includes("dahka_billing.subscriptions"));
});

test("missing migrations are those with an absent relation", () => {
  const migrations = [
    { name: "0002_billing_accounts.sql", relations: ["dahka_billing.customers"] },
    { name: "0009_identity_accounts.sql", relations: ["dahka_identity.accounts"] },
  ];
  assert.deepEqual(missingMigrations(migrations, ["dahka_billing.customers"]), [
    { name: "0009_identity_accounts.sql", missing: ["dahka_identity.accounts"] },
  ]);
  assert.deepEqual(
    missingMigrations(migrations, ["DAHKA_BILLING.CUSTOMERS", "dahka_identity.accounts"]),
    [],
    "comparison is case-insensitive, PostgreSQL lowercases identifiers",
  );
});

test("the report says what to do next and never prints a URL", () => {
  const upToDate = renderReport({
    source: "POSTGRES_URL",
    serverVersion: "PostgreSQL 17.12",
    migrations: [{ name: "0009_identity_accounts.sql", relations: ["a.b"] }],
    presentRelations: ["a.b"],
    pending: [],
  });
  assert.match(upToDate, /lue depuis POSTGRES_URL/);
  assert.match(upToDate, /à jour/);

  const behind = renderReport({
    source: "DATABASE_URL",
    serverVersion: "PostgreSQL 17.12",
    migrations: [{ name: "0009_identity_accounts.sql", relations: ["a.b"] }],
    presentRelations: [],
    pending: [{ name: "0009_identity_accounts.sql", missing: ["a.b"] }],
  });
  assert.match(behind, /1 migration\(s\) non appliquée\(s\)/);
  assert.match(behind, /npm run db:doctor -- --apply/);
  assert.equal(behind.includes("postgres://"), false);
});
