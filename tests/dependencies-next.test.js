import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Next.js and its ESLint plugin stay on the same pinned version", async () => {
  const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  const lock = JSON.parse(
    await readFile(new URL("../package-lock.json", import.meta.url), "utf8"),
  );

  const next = pkg.dependencies.next;
  assert.match(next, /^\d+\.\d+\.\d+$/, "next must stay pinned to an exact version");
  assert.equal(pkg.devDependencies["@next/eslint-plugin-next"], next);
  assert.equal(lock.packages[""].dependencies.next, next);
  assert.equal(lock.packages[""].devDependencies["@next/eslint-plugin-next"], next);
  assert.equal(lock.packages["node_modules/next"].version, next);
});
