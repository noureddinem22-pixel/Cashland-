import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const dreamingDoc = await readFile(
  new URL("../docs/DREAMING.md", import.meta.url),
  "utf8",
);

test("DREAMING documentation distinguishes the public catalogue from the protected internal catalogue", () => {
  assert.match(dreamingDoc, /dreaming-catalogue-autonome\.pages\.dev/);
  assert.match(dreamingDoc, /dahka-catalogue-autonome\.vercel\.app/);
  assert.match(dreamingDoc, /espace interne distinct/);
  assert.match(dreamingDoc, /Il ne doit pas être rendu public/);
  assert.match(dreamingDoc, /seul le catalogue Cloudflare Pages est\s+public/);
});

test("DREAMING documentation keeps the dynamic catalogue and workflow failures unproven", () => {
  assert.match(dreamingDoc, /2026-12-25 00:37 UTC/);
  assert.doesNotMatch(dreamingDoc, /2025-12-25 00:37 UTC/);
  assert.match(dreamingDoc, /Chargement du catalogue…/);
  assert.match(dreamingDoc, /zéro étape exécutée/);
  assert.match(dreamingDoc, /cause exacte n'est pas prouvée/);
  assert.match(dreamingDoc, /ne prouve ni vente ni disponibilité transactionnelle/);
});
