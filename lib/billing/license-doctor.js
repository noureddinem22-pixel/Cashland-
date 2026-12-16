import {
  isValidManualPublicKey,
  issueManualLicenseV2,
  verifyManualLicenseV2,
} from "./manual-license-v2.js";

const CHECK_NONCE = "license-doctor-check";

export function diagnoseManualKeyPair({ privateKey, publicKey, now = Date.now() } = {}) {
  if (typeof privateKey !== "string" || !privateKey.trim()) {
    return { ok: false, code: "MISSING_PRIVATE_KEY" };
  }
  if (typeof publicKey !== "string" || !publicKey.trim()) {
    return { ok: false, code: "MISSING_PUBLIC_KEY" };
  }
  if (!isValidManualPublicKey(publicKey)) {
    return { ok: false, code: "INVALID_PUBLIC_KEY" };
  }

  let issued;
  try {
    issued = issueManualLicenseV2({
      plan: "pro",
      days: 1,
      privateKey,
      now,
      nonce: CHECK_NONCE,
    });
  } catch {
    return { ok: false, code: "INVALID_PRIVATE_KEY" };
  }

  if (!verifyManualLicenseV2(issued.license, publicKey, now)) {
    return { ok: false, code: "PAIR_MISMATCH" };
  }
  return { ok: true, code: "PAIR_MATCH", expiresAt: issued.expiresAt };
}

export function licenseMatchesPublicKey(license, publicKey, now = Date.now()) {
  if (!isValidManualPublicKey(publicKey)) return false;
  return Boolean(verifyManualLicenseV2(license, publicKey, now));
}

export function readPublicKeyFromVercelConfig(config) {
  const value = config?.env?.MANUAL_LICENSE_PUBLIC_KEY;
  return typeof value === "string" ? value.trim() : "";
}
