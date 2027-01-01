import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import {
  AI_AUTH_CODES,
  authenticateAiControl,
  getAiControlConfig,
  isAiControlEnabled,
} from "../lib/ai/auth.js";
import { GET as providersGET } from "../app/api/ai/providers/route.js";
import { POST as probePOST } from "../app/api/ai/probe/route.js";
import { POST as planPOST } from "../app/api/ai/plan/route.js";
import { POST as runPOST } from "../app/api/ai/run/route.js";

const TOKEN = "operator-token-0123456789";
const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

function bearer(token) {
  return new Request("http://localhost/api/ai/providers", {
    headers: { authorization: `Bearer ${token}`, host: "localhost" },
  });
}

function post(path, body, token) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      host: "localhost",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

test("a token shorter than 16 characters does not count as configured", () => {
  assert.equal(getAiControlConfig({ AI_CONTROL_TOKEN: "short" }).configured, false);
  assert.equal(getAiControlConfig({ AI_CONTROL_TOKEN: "x".repeat(16) }).configured, true);
  assert.equal(getAiControlConfig({}).configured, false);
});

test("ADMIN_API_TOKEN is an accepted fallback, but the dedicated token wins", () => {
  assert.equal(getAiControlConfig({ ADMIN_API_TOKEN: TOKEN }).configured, true);
  assert.equal(authenticateAiControl(bearer(TOKEN), { ADMIN_API_TOKEN: TOKEN }).ok, true);

  // One authority only: when both are set, the admin token stops working.
  const env = { AI_CONTROL_TOKEN: TOKEN, ADMIN_API_TOKEN: "other-token-0123456789" };
  assert.equal(authenticateAiControl(bearer(TOKEN), env).ok, true);
  assert.equal(authenticateAiControl(bearer("other-token-0123456789"), env).ok, false);
});

test("with no token configured the check fails closed with 503", () => {
  const result = authenticateAiControl(bearer(TOKEN), {});
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.equal(result.code, AI_AUTH_CODES.notConfigured);
  assert.equal(isAiControlEnabled({}), false);
});

test("a missing or wrong bearer is refused with 401", () => {
  const env = { AI_CONTROL_TOKEN: TOKEN };
  assert.equal(authenticateAiControl(bearer("wrong-token-0123456789"), env).status, 401);
  assert.equal(authenticateAiControl(new Request("http://x/"), env).status, 401);
  assert.equal(
    authenticateAiControl(new Request("http://x/", { headers: { authorization: TOKEN } }), env)
      .status,
    401,
  );
  assert.equal(authenticateAiControl(bearer(TOKEN), env).ok, true);
});

test("a token of a different length is refused without throwing", () => {
  const env = { AI_CONTROL_TOKEN: TOKEN };
  assert.equal(authenticateAiControl(bearer("a"), env).ok, false);
  assert.equal(authenticateAiControl(bearer(`${TOKEN}extra`), env).ok, false);
});

test("the providers route serves nothing without a configured token", async () => {
  delete process.env.AI_CONTROL_TOKEN;
  delete process.env.ADMIN_API_TOKEN;
  const response = await providersGET(bearer(TOKEN));
  assert.equal(response.status, 503);
  const payload = await response.json();
  assert.equal(payload.code, "AI_CONTROL_NOT_CONFIGURED");
});

test("the providers route refuses a wrong token but serves the right one", async () => {
  process.env.AI_CONTROL_TOKEN = TOKEN;

  const refused = await providersGET(bearer("not-the-token-0123456789"));
  assert.equal(refused.status, 401);
  assert.equal(refused.headers.get("www-authenticate"), 'Bearer realm="dahka-ai"');

  const served = await providersGET(bearer(TOKEN));
  assert.equal(served.status, 200);
  const payload = await served.json();
  assert.equal(payload.counts.total, 20);
  assert.equal(payload.connectedCount, 0);
});

test("the probe route cannot be used to spend provider quota anonymously", async () => {
  process.env.AI_CONTROL_TOKEN = TOKEN;
  const anonymous = await probePOST(post("/api/ai/probe", { provider: "openai" }));
  assert.equal(anonymous.status, 401);
});

test("the plan route is gated too", async () => {
  process.env.AI_CONTROL_TOKEN = TOKEN;
  const anonymous = await planPOST(post("/api/ai/plan", { prompt: "hello" }));
  assert.equal(anonymous.status, 401);

  const served = await planPOST(post("/api/ai/plan", { prompt: "hello" }, TOKEN));
  assert.equal(served.status, 200);
  const payload = await served.json();
  assert.equal(payload.inferenceExecuted, false);
  assert.equal(payload.plan.executable, false);
});

test("the run route, which can spend money, is gated too", async () => {
  process.env.AI_CONTROL_TOKEN = TOKEN;
  const anonymous = await runPOST(post("/api/ai/run", { prompt: "hello" }));
  assert.equal(anonymous.status, 401);

  const served = await runPOST(post("/api/ai/run", { prompt: "hello" }, TOKEN));
  assert.equal(served.status, 200);
  const payload = await served.json();
  assert.equal(payload.inferenceExecuted, false);
  assert.equal(payload.execution.code, "NOT_EXECUTABLE");
  assert.equal(served.headers.get("cache-control"), "no-store");
});

test("a same-origin check still runs before the token check", async () => {
  process.env.AI_CONTROL_TOKEN = TOKEN;
  const crossOrigin = new Request("http://localhost/api/ai/providers", {
    headers: { origin: "https://evil.example", host: "localhost" },
  });
  const response = await providersGET(crossOrigin);
  assert.equal(response.status, 403);
});

test("the console defaults to locked and never stores the token", () => {
  const client = readFileSync(
    new URL("../app/ai-control-center/ai-console.js", import.meta.url),
    "utf8",
  );
  // No browser persistence of a credential, of any kind. The check looks for
  // real calls, not for the words in a comment.
  for (const pattern of [
    /localStorage\s*\.\s*setItem/,
    /localStorage\s*\.\s*getItem/,
    /sessionStorage\s*\.\s*setItem/,
    /sessionStorage\s*\.\s*getItem/,
    /document\s*\.\s*cookie\s*=/,
  ]) {
    assert.ok(!pattern.test(client), pattern.source);
  }
  // Locked until unlocked, and disabled when the server has no token.
  assert.match(client, /if \(!enabled\)/);
  assert.match(client, /if \(!unlocked\)/);
  assert.match(client, /type="password"/);
  assert.match(client, /autoComplete="off"/);
});

test("the page decides availability server-side", () => {
  const page = readFileSync(
    new URL("../app/ai-control-center/page.js", import.meta.url),
    "utf8",
  );
  assert.match(page, /isAiControlEnabled\(process\.env\)/);
});
