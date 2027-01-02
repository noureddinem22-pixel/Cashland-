import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const workflow = (name) =>
  readFile(new URL(`../.github/workflows/${name}`, import.meta.url), "utf8");

function stepNames(source) {
  return [...source.matchAll(/^ {6}- name: (.+)$/gm)].map((match) =>
    match[1].trim(),
  );
}

test("the manual deploy checks its secrets before spending a build", async () => {
  const source = await workflow("vercel-deploy.yml");
  const names = stepNames(source);
  assert.equal(names[0], "Check Vercel credentials");
  assert.ok(
    names.indexOf("Install dependencies") > 0,
    "a missing token must fail before npm ci runs",
  );
});

test("a skipped backup is a warning with a summary, never a silent green", async () => {
  const source = await workflow("db-backup.yml");
  assert.match(source, /::warning::DATABASE_URL is not set; no backup was taken/);
  assert.match(source, /GITHUB_STEP_SUMMARY/);
  assert.equal(
    source.includes("::notice::DATABASE_URL is not set"),
    false,
    "a notice is easy to miss; the absence of a backup must warn",
  );
});

test("no backup job can report success without uploading a dump", async () => {
  const source = await workflow("db-backup.yml");
  const upload = source.slice(source.indexOf("Upload backup artifact"));
  assert.match(upload, /if: steps\.check\.outputs\.configured == 'true'/);
  assert.match(upload, /actions\/upload-artifact@/);
});
