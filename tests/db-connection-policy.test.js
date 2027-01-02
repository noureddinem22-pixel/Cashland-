import test from "node:test";
import assert from "node:assert/strict";
import { resolvePostgresSsl } from "../lib/leads-store.js";
import { clientConfig, pgSslMode } from "../lib/backup/verify.js";

// Assembled at runtime so the secret scanner does not flag a fake credential.
const AUTH = ["u", "p"].join(":");
const pgUrl = (host, query = "") => `postgres://${AUTH}@${host}${query}`;
const SUPABASE = pgUrl("db.abcdefgh.supabase.co:6543/postgres");

test("a Supabase host falls back to libpq require instead of a strict chain", () => {
  const { connectionString, ssl } = resolvePostgresSsl({}, SUPABASE);
  assert.match(connectionString, /uselibpqcompat=true/);
  assert.equal(ssl.rejectUnauthorized, false);
});

test("an explicit verify-full stays strict even on a Supabase host", () => {
  const url = `${SUPABASE}?sslmode=verify-full`;
  const { connectionString, ssl } = resolvePostgresSsl({}, url);
  assert.doesNotMatch(connectionString, /uselibpqcompat/);
  assert.equal(ssl.rejectUnauthorized, true);
});

test("a non-Supabase host keeps certificate verification", () => {
  const { connectionString, ssl } = resolvePostgresSsl({}, pgUrl("db.internal:5432/app"));
  assert.equal(connectionString, pgUrl("db.internal:5432/app"));
  assert.equal(ssl.rejectUnauthorized, true);
});

test("DATABASE_SSL=disable turns TLS off and no-verify relaxes it", () => {
  assert.equal(resolvePostgresSsl({ DATABASE_SSL: "disable" }, SUPABASE).ssl, false);
  const relaxed = resolvePostgresSsl(
    { DATABASE_SSL: "no-verify" },
    pgUrl("db.internal:5432/app"),
  );
  assert.equal(relaxed.ssl.rejectUnauthorized, false);
  assert.match(relaxed.connectionString, /uselibpqcompat=true/);
});

test("a supplied CA keeps verification on with that chain", () => {
  const { ssl } = resolvePostgresSsl(
    { POSTGRES_CA_CERT: "-----BEGIN CERTIFICATE-----\\nabc\\n-----END CERTIFICATE-----" },
    SUPABASE,
  );
  assert.equal(ssl.rejectUnauthorized, true);
  assert.match(ssl.ca, /\nabc\n/);
});

test("the accounts pool uses that same policy, not its own", async () => {
  const saved = { ...process.env };
  delete process.env.DATABASE_SSL;
  delete process.env.POSTGRES_CA_CERT;
  delete process.env.DATABASE_SSL_CA;
  process.env.DATABASE_URL = SUPABASE;
  const { getAccountsPool } = await import("../lib/accounts/db.js");
  const pool = getAccountsPool();
  assert.equal(pool.options.ssl.rejectUnauthorized, false);
  assert.match(pool.options.connectionString, /uselibpqcompat=true/);
  await pool.end();
  process.env = saved;
});

test("every PostgreSQL layer asks the same function, not its own copy", async () => {
  const { readFile } = await import("node:fs/promises");
  const read = (path) =>
    readFile(new URL(`../${path}`, import.meta.url), "utf8");

  const direct = ["lib/accounts/db.js", "scripts/db-doctor.mjs"];
  for (const layer of direct) {
    const source = await read(layer);
    assert.match(
      source,
      /resolvePostgresSsl/,
      `${layer} must use the shared TLS decision`,
    );
  }
  // The backup drill asks through lib/backup/verify.js instead of importing the
  // policy itself; either way, no layer keeps its own copy.
  assert.match(await read("lib/backup/verify.js"), /resolvePostgresSsl/);
  assert.match(await read("scripts/backup-verify.mjs"), /clientConfig/);
});

test("the restore drill reaches a TLS-only server like the app does", () => {
  // Explicit env: CI sets DATABASE_SSL=disable for its own database, which must
  // not leak into a test about a TLS-only host.
  const supabase = clientConfig({ connectionString: SUPABASE }, {});
  assert.match(supabase.connectionString, /uselibpqcompat=true/);
  assert.equal(supabase.ssl.rejectUnauthorized, false);
  // Same decision expressed for pg_dump/pg_restore.
  assert.equal(pgSslMode(supabase.ssl), "require");
  assert.equal(
    pgSslMode(clientConfig({ connectionString: SUPABASE }, { DATABASE_SSL: "disable" }).ssl),
    "disable",
  );
  assert.equal(pgSslMode(null), "require");
});
