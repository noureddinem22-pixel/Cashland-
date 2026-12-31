import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const MIGRATION_URL = new URL("../db/migrations/0009_identity_accounts.sql", import.meta.url);

async function migration() {
  return readFile(MIGRATION_URL, "utf8");
}

const TABLES = ["accounts", "users", "members", "sessions", "api_keys", "invitations"];

test("the identity migration only adds objects and is re-runnable", async () => {
  const sql = await migration();
  for (const table of TABLES) {
    assert.match(sql, new RegExp(`create table if not exists dahka_identity\\.${table} \\(`), table);
    assert.match(sql, new RegExp(`alter table dahka_identity\\.${table} enable row level security;`), table);
  }
  assert.match(sql, /create schema if not exists dahka_identity;/);
  for (const index of ["members_user_idx", "sessions_user_idx", "api_keys_account_idx", "invitations_account_idx"]) {
    assert.match(sql, new RegExp(`create index if not exists ${index}`), index);
  }
  // No destructive statement: this must survive an existing database.
  assert.equal(/\bdrop\b/i.test(sql), false);
  assert.equal(/\btruncate\b/i.test(sql), false);
});

test("the schema can never store the bearer material in the clear", async () => {
  const sql = await migration();
  // Only digests are columns; the token/secret themselves never are.
  assert.equal(/\btoken\s+text\b/i.test(sql), false);
  assert.equal(/\bsecret\s+text\b/i.test(sql), false);
  assert.equal(/\bpassword\s+text\b/i.test(sql), false);
  assert.match(sql, /token_hash text not null/);
  assert.match(sql, /key_hash text not null/);
  assert.match(sql, /password_hash text not null/);
});

test("the constraints that carry security are declared", async () => {
  const sql = await migration();
  assert.match(sql, /constraint users_email_unique unique \(email\)/);
  assert.match(sql, /constraint users_email_lowercase check \(email = lower\(email\)\)/);
  assert.match(sql, /constraint sessions_token_hash_unique unique \(token_hash\)/);
  assert.match(sql, /constraint api_keys_prefix_unique unique \(prefix\)/);
  assert.match(sql, /constraint invitations_token_hash_unique unique \(token_hash\)/);
  assert.match(sql, /constraint members_role_check check \(role in \('owner', 'member'\)\)/);
  assert.match(sql, /constraint accounts_plan_check check \(plan in \('free', 'pro', 'business', 'enterprise'\)\)/);
  assert.match(sql, /constraint users_status_check check \(status in \('active', 'disabled'\)\)/);
});

test("deleting an account or a user removes its sessions, keys and invitations", async () => {
  const sql = await migration();
  assert.match(sql, /user_id uuid not null references dahka_identity\.users\(id\) on delete cascade/);
  assert.match(sql, /account_id uuid not null references dahka_identity\.accounts\(id\) on delete cascade/);
});
