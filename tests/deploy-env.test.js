import test from "node:test";
import assert from "node:assert/strict";
import { applyVercelEnv } from "../lib/deploy-env.js";

test("fills missing variables from the vercel.json env block", () => {
  const env = {};
  const result = applyVercelEnv({
    env,
    content: JSON.stringify({
      env: { MANUAL_LICENSES: "true", SITE_URL: "https://x.test" },
    }),
  });
  assert.equal(result.applied, 2);
  assert.equal(env.MANUAL_LICENSES, "true");
  assert.equal(env.SITE_URL, "https://x.test");
});

test("never overrides an explicit environment value", () => {
  const env = { MANUAL_LICENSES: "false" };
  const result = applyVercelEnv({
    env,
    content: JSON.stringify({ env: { MANUAL_LICENSES: "true" } }),
  });
  assert.equal(result.applied, 0);
  assert.equal(env.MANUAL_LICENSES, "false");
});

test("skips blank and non-string values", () => {
  const env = {};
  const result = applyVercelEnv({
    env,
    content: JSON.stringify({ env: { EMPTY: "", NUM: 42, OK: "yes" } }),
  });
  assert.equal(result.applied, 1);
  assert.equal(env.OK, "yes");
  assert.equal(env.NUM, undefined);
});

test("malformed content or a missing env block applies nothing", () => {
  assert.equal(applyVercelEnv({ env: {}, content: "not json" }).applied, 0);
  assert.equal(applyVercelEnv({ env: {}, content: JSON.stringify({}) }).applied, 0);
  assert.equal(
    applyVercelEnv({ env: {}, content: JSON.stringify({ env: ["a"] }) }).applied,
    0,
  );
});

test("a missing file is not an error", () => {
  const result = applyVercelEnv({ env: {}, file: "does-not-exist.json" });
  assert.equal(result.applied, 0);
  assert.equal(result.source, "");
});
