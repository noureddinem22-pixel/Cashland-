import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  diagnoseManualKeyPair,
  licenseMatchesPublicKey,
  readPublicKeyFromVercelConfig,
} from "../lib/billing/license-doctor.js";
import {
  generateManualKeyPair,
  issueManualLicenseV2,
} from "../lib/billing/manual-license-v2.js";

const NOW = Date.parse("2026-12-16T12:00:00.000Z");

test("a matching private/public pair is diagnosed as valid", () => {
  const pair = generateManualKeyPair();
  const result = diagnoseManualKeyPair({
    privateKey: pair.privateKey,
    publicKey: pair.publicKey,
    now: NOW,
  });
  assert.equal(result.ok, true);
  assert.equal(result.code, "PAIR_MATCH");
});

test("a mismatched public key is rejected", () => {
  const pair = generateManualKeyPair();
  const other = generateManualKeyPair();
  const result = diagnoseManualKeyPair({
    privateKey: pair.privateKey,
    publicKey: other.publicKey,
    now: NOW,
  });
  assert.deepEqual(result, { ok: false, code: "PAIR_MISMATCH" });
});

test("missing or invalid material is reported with a stable code", () => {
  const pair = generateManualKeyPair();
  assert.equal(
    diagnoseManualKeyPair({ privateKey: "", publicKey: pair.publicKey }).code,
    "MISSING_PRIVATE_KEY",
  );
  assert.equal(
    diagnoseManualKeyPair({ privateKey: pair.privateKey, publicKey: "" }).code,
    "MISSING_PUBLIC_KEY",
  );
  assert.equal(
    diagnoseManualKeyPair({
      privateKey: pair.privateKey,
      publicKey: "not-a-key",
    }).code,
    "INVALID_PUBLIC_KEY",
  );
  assert.equal(
    diagnoseManualKeyPair({
      privateKey: "not-a-key",
      publicKey: pair.publicKey,
    }).code,
    "INVALID_PRIVATE_KEY",
  );
});

test("an issued license is checked against the configured public key", () => {
  const pair = generateManualKeyPair();
  const issued = issueManualLicenseV2({
    plan: "pro",
    days: 30,
    privateKey: pair.privateKey,
    now: NOW,
  });
  assert.equal(licenseMatchesPublicKey(issued.license, pair.publicKey, NOW), true);
  assert.equal(
    licenseMatchesPublicKey(issued.license, generateManualKeyPair().publicKey, NOW),
    false,
  );
  assert.equal(licenseMatchesPublicKey(issued.license, "", NOW), false);
});

test("vercel.json public key extraction is defensive", () => {
  assert.equal(
    readPublicKeyFromVercelConfig({
      env: { MANUAL_LICENSE_PUBLIC_KEY: " key " },
    }),
    "key",
  );
  assert.equal(readPublicKeyFromVercelConfig({ env: {} }), "");
  assert.equal(readPublicKeyFromVercelConfig(null), "");
});

test("the issue CLI refuses a private key that does not match the public key", () => {
  const pair = generateManualKeyPair();
  const other = generateManualKeyPair();
  const dir = mkdtempSync(join(tmpdir(), "dahka-license-"));
  const keyPath = join(dir, "private.key");
  writeFileSync(keyPath, pair.privateKey + "\n", { mode: 0o600 });

  try {
    const ok = execFileSync(
      process.execPath,
      [
        "scripts/issue-license.mjs",
        "--private-key",
        keyPath,
        "--public-key",
        pair.publicKey,
        "--plan",
        "pro",
        "--days",
        "1",
      ],
      { encoding: "utf8", cwd: process.cwd() },
    );
    assert.match(ok, /License: DAHKA2-/);
    assert.match(ok, /Activate at: https:\/\/.+\/pricing#license/);

    assert.throws(
      () =>
        execFileSync(
          process.execPath,
          [
            "scripts/issue-license.mjs",
            "--private-key",
            keyPath,
            "--public-key",
            other.publicKey,
            "--plan",
            "pro",
            "--days",
            "1",
          ],
          { encoding: "utf8", cwd: process.cwd(), stdio: "pipe" },
        ),
      (error) => {
        assert.equal(error.status, 1);
        assert.doesNotMatch(String(error.stdout || ""), /License: DAHKA2-/);
        assert.match(
          String(error.stderr || ""),
          /does not match MANUAL_LICENSE_PUBLIC_KEY/,
        );
        return true;
      },
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
