import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

const pageSource = () =>
  readFile(new URL("../app/compte/page.js", import.meta.url), "utf8");
const consoleSource = () =>
  readFile(new URL("../app/account-console.js", import.meta.url), "utf8");

test("/compte is private: noindex, nofollow, dynamic, self-canonical", async () => {
  const source = await pageSource();
  assert.match(source, /export const dynamic = "force-dynamic";/);
  assert.match(source, /robots: \{ index: false, follow: false \}/);
  assert.match(source, /canonical: "\/compte"/);
  assert.match(source, /<h1>Mon compte DAHKA OS<\/h1>/);
  // The console is a client island; the page itself stays a server component.
  assert.match(source, /import AccountConsole from "\.\.\/account-console\.js";/);
  assert.equal(source.includes('"use client"'), false);
});

test("/compte stays out of the sitemap and the robots contract is unchanged", async () => {
  const entries = await sitemap();
  assert.equal(
    entries.some((entry) => entry.url.endsWith("/compte")),
    false,
  );
  // The robots contract is exactly "block /api/": private pages are kept out
  // with their own noindex, not by widening the disallow list.
  const rule = robots().rules.find((entry) => entry.userAgent === "*");
  assert.deepEqual(rule.disallow, ["/api/"]);
});

test("the console only calls the documented account endpoints", async () => {
  const source = await consoleSource();
  assert.match(source, /^"use client";/);
  const endpoints = [...source.matchAll(/"(\/api\/account\/[a-z-]+)"/g)].map((match) => match[1]);
  assert.ok(endpoints.length >= 3);
  const allowed = new Set([
    "/api/account/session",
    "/api/account/login",
    "/api/account/register",
    "/api/account/logout",
    "/api/account/api-keys",
    "/api/account/invitations",
    "/api/account/members",
    "/api/account/usage",
  ]);
  for (const endpoint of endpoints) assert.ok(allowed.has(endpoint), endpoint);

  // No client-side secret storage and no HTML injection.
  assert.equal(source.includes("localStorage"), false);
  assert.equal(source.includes("sessionStorage"), false);
  assert.equal(source.includes("dangerouslySetInnerHTML"), false);
  // A created key is displayed once and never persisted by the client.
  assert.match(source, /elle ne sera plus affichée/);
});

test("the password field states the 12 character floor and never prefills it", async () => {
  const source = await consoleSource();
  assert.match(source, /minLength=\{12\}/);
  assert.match(source, /autoComplete=\{tab === "login" \? "current-password" : "new-password"\}/);
  assert.match(source, /password: ""/);
});
