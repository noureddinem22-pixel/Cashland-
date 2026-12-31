import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readManualKeyState } from "../lib/billing/manual-key-state.js";
import { generateManualKeyPair } from "../lib/billing/manual-license-v2.js";

const dirs = [];
function tempDir() {
  const dir = mkdtempSync(join(tmpdir(), "dahka-key-"));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  while (dirs.length > 0) rmSync(dirs.pop(), { recursive: true, force: true });
});

test("no public key means no manual key state at all", () => {
  assert.equal(readManualKeyState({ config: {} }), null);
  assert.equal(readManualKeyState({}), null);
});

test("a missing private key file is reported, not guessed", () => {
  const { publicKey } = generateManualKeyPair();
  const state = readManualKeyState({
    config: { manualPublicKey: publicKey },
    privateKeyPath: join(tempDir(), "absent.key"),
  });
  assert.equal(state.present, false);
  assert.equal(state.matches, false);
  assert.equal(state.code, "MISSING_PRIVATE_KEY");
});

test("a real pair matches and a foreign private key does not", () => {
  const dir = tempDir();
  const pair = generateManualKeyPair();
  const other = generateManualKeyPair();
  const path = join(dir, "manual.key");

  writeFileSync(path, pair.privateKey);
  const good = readManualKeyState({
    config: { manualPublicKey: pair.publicKey },
    privateKeyPath: path,
  });
  assert.equal(good.present, true);
  assert.equal(good.matches, true);
  assert.equal(good.code, "PAIR_MATCH");

  writeFileSync(path, other.privateKey);
  const mismatched = readManualKeyState({
    config: { manualPublicKey: pair.publicKey },
    privateKeyPath: path,
  });
  assert.equal(mismatched.matches, false);
  assert.equal(mismatched.code, "PAIR_MISMATCH");
});

test("MANUAL_LICENSE_PRIVATE_KEY_FILE is honoured when no path is passed", () => {
  const dir = tempDir();
  const pair = generateManualKeyPair();
  const path = join(dir, "env.key");
  writeFileSync(path, pair.privateKey);
  const state = readManualKeyState({
    config: { manualPublicKey: pair.publicKey },
    env: { MANUAL_LICENSE_PRIVATE_KEY_FILE: path },
  });
  assert.equal(state.path, path);
  assert.equal(state.matches, true);
});
