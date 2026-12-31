import test from "node:test";
import assert from "node:assert/strict";
import { isDatabaseConfigured, resolveDatabaseUrl } from "../lib/db/connection.js";
import { isAccountsEnabled } from "../lib/accounts/flags.js";

// Production taught this lesson: Vercel's Postgres integration publishes
// POSTGRES_URL, so a deployment can hold a real database while every layer that
// reads only DATABASE_URL reports itself closed.

test("DATABASE_URL wins when both are set", () => {
  const resolved = resolveDatabaseUrl({
    DATABASE_URL: "postgres://a/db",
    POSTGRES_URL: "postgres://b/db",
  });
  assert.deepEqual(resolved, { url: "postgres://a/db", source: "DATABASE_URL" });
});

test("POSTGRES_URL is accepted when DATABASE_URL is absent", () => {
  const resolved = resolveDatabaseUrl({ POSTGRES_URL: " postgres://b/db " });
  assert.deepEqual(resolved, { url: "postgres://b/db", source: "POSTGRES_URL" });
});

test("blank values do not count as configuration", () => {
  assert.deepEqual(resolveDatabaseUrl({ DATABASE_URL: "   ", POSTGRES_URL: "" }), {
    url: "",
    source: null,
  });
  assert.equal(isDatabaseConfigured({}), false);
  assert.equal(isDatabaseConfigured({ POSTGRES_URL: "postgres://b/db" }), true);
});

test("accounts stay closed without ACCOUNTS_ENABLED, whatever the URL", () => {
  assert.equal(isAccountsEnabled({ POSTGRES_URL: "postgres://b/db" }), false);
  assert.equal(
    isAccountsEnabled({ ACCOUNTS_ENABLED: "true", POSTGRES_URL: "postgres://b/db" }),
    true,
  );
  assert.equal(isAccountsEnabled({ ACCOUNTS_ENABLED: "true" }), false);
});
