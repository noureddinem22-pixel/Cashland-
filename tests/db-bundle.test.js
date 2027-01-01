import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";

const run = promisify(execFile);
const COMMITTED = new URL("../db/bundle/production.sql", import.meta.url);

// The bundle is committed so the owner can copy it straight from the repository
// into the Supabase SQL editor. Regenerating it must not drift from the
// migrations, otherwise the pasted schema would silently miss a table.
test("le bundle commité correspond aux migrations", async () => {
  const { stdout } = await run("node", ["scripts/db-bundle.mjs"], {
    cwd: new URL("..", import.meta.url),
    maxBuffer: 10 * 1024 * 1024,
  });
  const committed = await readFile(COMMITTED, "utf8");
  assert.equal(
    committed,
    stdout,
    "db/bundle/production.sql est périmé : lancer `npm run db:bundle -- --out db/bundle/production.sql`.",
  );
});

test("le bundle ne contient jamais les migrations AI Core", async () => {
  const committed = await readFile(COMMITTED, "utf8");
  assert.doesNotMatch(committed, /0001_ai_core_tenant_runtime/);
  assert.doesNotMatch(committed, /0004_app_runs/);
  assert.match(committed, /insert into public\.dahka_migration_state/);
});
