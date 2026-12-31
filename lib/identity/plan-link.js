// Links a verified billing entitlement to the signed-in DAHKA account, so the
// plan a customer pays for becomes the plan their API keys are metered against.
//
// Best effort by design: activation must succeed even when the account store is
// down, because the entitlement cookie is the source of truth for chat access.
// A failure here only delays the API quota, it never blocks the licence.

import { createIdentityRepository } from "./repository.js";
import { createIdentityService } from "./service.js";
import { readSessionToken } from "./session-cookie.js";
import { isDatabaseConfigured } from "../db/connection.js";

export async function linkPlanToAccount({
  request,
  plan,
  getPool,
  env = process.env,
  log = console,
} = {}) {
  const token = readSessionToken(request);
  if (!token) return { ok: false, skipped: "no_session" };
  if (!isDatabaseConfigured(env)) return { ok: false, skipped: "no_store" };
  if (typeof getPool !== "function") return { ok: false, skipped: "no_pool" };
  try {
    const service = createIdentityService({
      repository: createIdentityRepository({ getPool }),
    });
    const result = await service.syncPlanFromEntitlement({ token, plan });
    if (!result.ok) return { ok: false, skipped: result.code };
    return { ok: true, plan: result.plan, changed: result.changed };
  } catch (error) {
    log.warn?.("[identity] plan link failed", error?.name || "Error");
    return { ok: false, skipped: "store_error" };
  }
}
