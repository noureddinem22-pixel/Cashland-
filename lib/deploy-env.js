import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// vercel.json carries the non-secret launch config (MANUAL_LICENSES,
// BILLING_ENFORCEMENT, the sales address, the site URL and the Ed25519 public
// key). Read-only audit scripts that inspect process.env alone reported every
// manual path as blocked on a machine where the config lives in the repository,
// which is the opposite of what production serves. Existing environment values
// always win; only missing keys are filled.
export function applyVercelEnv({
  file = "vercel.json",
  env = process.env,
  content,
} = {}) {
  let raw = content;
  if (raw === undefined) {
    try {
      raw = readFileSync(resolve(file), "utf8");
    } catch {
      return { applied: 0, source: "" };
    }
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { applied: 0, source: "" };
  }

  const vars = parsed?.env;
  if (!vars || typeof vars !== "object" || Array.isArray(vars)) {
    return { applied: 0, source: "" };
  }

  let applied = 0;
  for (const [key, value] of Object.entries(vars)) {
    if (typeof value !== "string" || value === "") continue;
    if (env[key] !== undefined) continue;
    env[key] = value;
    applied += 1;
  }
  return { applied, source: file };
}
