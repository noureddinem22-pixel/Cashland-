import test from "node:test";
import assert from "node:assert/strict";
import { resolvePostgresSsl } from "../lib/leads-store.js";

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
