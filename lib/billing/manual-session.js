import { readCookie, serializeCookie } from "../cookies.js";
import { getEntitlement } from "./entitlement.js";
import { deriveEntitlement } from "./lifecycle.js";
import { verifyManualLicenseV2 } from "./manual-license-v2.js";

export const MANUAL_LICENSE_COOKIE = "dahka_manual_license";

export function manualLicenseCookie(token, expiresAt, now = Date.now()) {
  const seconds = Math.max(
    60,
    Math.ceil((expiresAt - now) / 1000) + 86400
  );
  return serializeCookie(MANUAL_LICENSE_COOKIE, token, { maxAge: seconds });
}

export function clearManualLicenseCookie() {
  return serializeCookie(MANUAL_LICENSE_COOKIE, "", { maxAge: 0 });
}

export function readManualLicense(request, config, now = Date.now()) {
  if (!config?.manualLicenses) return null;
  const token = readCookie(request, MANUAL_LICENSE_COOKIE);
  if (!token) return null;
  const verified = verifyManualLicenseV2(token, config.manualPublicKey, now);
  return verified ? { ...verified, token } : null;
}

export function manualEntitlement(license, config, now = Date.now()) {
  return deriveEntitlement({
    subscription: {
      id: license.subscriptionId,
      status: "active",
      current_period_end: license.expiresAt,
      metadata: {
        plan: license.plan,
        product: "dahka-chat",
        interval: "manual",
      },
    },
    plan: license.plan,
    product: "dahka-chat",
    interval: "manual",
    currency: config.currency,
    periodEnd: license.expiresAt,
    now,
    graceDays: config.graceDays,
  });
}

// Online entitlements and v1 manual keys use the signed cookie. Ed25519 manual
// keys are verified from the HttpOnly license cookie, so no server secret is
// needed to keep a manual customer signed in.
export function resolveEntitlement(request, config, now = Date.now()) {
  if (config.entitlementSecret?.length >= 32) {
    const entitlement = getEntitlement(request, config.entitlementSecret, now);
    if (entitlement) return entitlement;
  }
  const manual = readManualLicense(request, config, now);
  return manual ? manualEntitlement(manual, config, now) : null;
}
