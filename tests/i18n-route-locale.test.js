import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { htmlLang, ogLocale, skipToContentLabel } from "../lib/i18n/chrome.js";

const root = new URL("../", import.meta.url).pathname;

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (entry === "page.js" || entry === "layout.js") files.push(full);
  }
  return files;
}

test("translated pages stay dynamic so the layout can read the path locale", () => {
  // <html lang> is rendered by the root layout from the x-dahka-path-locale
  // request header. A force-static page would be prerendered with lang="fr".
  for (const tree of ["app/en", "app/es", "app/pt", "app/ar"]) {
    for (const file of walk(join(root, tree))) {
      const source = readFileSync(file, "utf8");
      assert.doesNotMatch(
        source,
        /export const dynamic = "force-static"/,
        `${file.replace(root, "")} is force-static and would publish lang="fr"`,
      );
    }
  }
});

test("the proxy forwards the hint of the requested path", () => {
  // The wiring is verified end to end by `npm run i18n:audit`, which checks the
  // rendered <html lang> of every sitemap URL. Here we only guard the contract.
  const source = readFileSync(new URL("../proxy.js", import.meta.url), "utf8");
  assert.match(source, /headers\.set\("x-dahka-path-locale", resolvePathLocale\(request\.nextUrl\.pathname\)\)/);
});

test("html lang, Open Graph locale and skip link follow the content locale", () => {
  assert.equal(htmlLang("es"), "es");
  assert.equal(htmlLang("dz"), "ar-DZ");
  assert.equal(htmlLang("unknown"), "fr");
  assert.equal(ogLocale("pt"), "pt_PT");
  assert.equal(ogLocale("dz"), "ar_DZ");
  const fr = { a11y: { skipToContent: "Aller au contenu principal" } };
  assert.equal(skipToContentLabel("es", fr), "Ir al contenido principal");
  assert.equal(skipToContentLabel("pt", fr), "Ir para o conteúdo principal");
  assert.equal(skipToContentLabel("en", { a11y: { skipToContent: "Skip" } }), "Skip");
});
