import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { diagnoseManualKeyPair } from "./license-doctor.js";

// Shared by the readiness and coverage CLIs so they never disagree about
// whether a manual key can actually be issued right now.
export function readManualKeyState({
  config,
  privateKeyPath,
  env = process.env,
} = {}) {
  if (!config?.manualPublicKey) return null;
  const path = resolve(
    privateKeyPath ||
      env.MANUAL_LICENSE_PRIVATE_KEY_FILE ||
      ".secrets/manual-license-private.key",
  );
  let privateKey = "";
  try {
    privateKey = readFileSync(path, "utf8").trim();
  } catch {
    privateKey = "";
  }
  const diagnosis = diagnoseManualKeyPair({
    privateKey,
    publicKey: config.manualPublicKey,
  });
  return {
    path,
    present: Boolean(privateKey),
    matches: diagnosis.ok,
    code: diagnosis.code,
  };
}
