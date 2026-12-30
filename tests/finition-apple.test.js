import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { getMessages } from "../lib/i18n/messages.js";
import { skipToContentLabel } from "../lib/i18n/chrome.js";

function read(path) {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

function appFiles(dir = new URL("../app", import.meta.url).pathname) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return appFiles(path);
    return entry.name.endsWith(".js") ? [path] : [];
  });
}

test("finition Apple: lien d'évitement localisé vers le contenu principal", () => {
  const layout = read("app/layout.js");
  assert.match(layout, /className="skip-link" href="#contenu"/);
  assert.match(layout, /skipToContentLabel\(contentLocale, messages\)/);
  for (const locale of ["fr", "en", "ar", "dz", "es", "pt"]) {
    assert.ok(skipToContentLabel(locale, getMessages(locale)).length > 3, locale);
  }
});

test("finition Apple: chaque <main> est la cible du lien d'évitement", () => {
  let mains = 0;
  for (const file of appFiles()) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/<main\b[^>]*>/g)) {
      mains += 1;
      assert.match(match[0], /id="contenu"/, file);
    }
  }
  assert.ok(mains >= 40, `mains=${mains}`);
});

test("finition Apple: mouvement réduit, contraste et zones tactiles 44 px", () => {
  const css = read("app/globals.css");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /@media \(prefers-contrast: more\)/);
  assert.match(css, /\.skip-link:focus-visible/);
  assert.match(css, /min-height: 44px/);
  assert.match(css, /overflow-wrap: break-word/);
});

test("finition Apple: métadonnées PWA Apple et aucune image sans alt", () => {
  const layout = read("app/layout.js");
  assert.match(layout, /appleWebApp: \{ capable: true/);
  assert.match(layout, /formatDetection: \{ telephone: false \}/);
  for (const file of appFiles()) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/<img\b[^>]*>/g)) {
      assert.match(match[0], /\balt=/, file);
    }
  }
});
