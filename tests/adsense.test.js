import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Verrouillage AdSense : le fichier public/ads.txt doit contenir exactement
// la ligne standard Google pour l'identifiant éditeur partagé par le
// propriétaire du site, et rien d'autre. Toute modification doit être un
// acte délibéré accompagné d'une mise à jour de ce test.
test("ads.txt declares exactly the site owner's Google publisher line", () => {
  const content = readFileSync(
    new URL("../public/ads.txt", import.meta.url),
    "utf8",
  );
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
  assert.deepEqual(lines, [
    "google.com, pub-4465658136413709, DIRECT, f08c47fec0942fa0",
  ]);
});
