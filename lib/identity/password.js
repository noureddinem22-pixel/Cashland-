// Password hashing for DAHKA OS accounts.
//
// scrypt from node:crypto, no dependency, no secret to rotate. N=2^14 keeps
// each hash near 30 ms on the deployment target while staying inside Node's
// default 32 MB scrypt budget; raising N means raising `maxmem` with it.
// The stored value is self-describing, so the parameters can move without a
// migration: a hash is verified with the parameters written inside it.

import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

const PARAMS = Object.freeze({ N: 16384, r: 8, p: 1 });
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const ALGORITHM = "scrypt";

export const PASSWORD_HASH_PREFIX = `${ALGORITHM}$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$`;

async function derive(password, salt, { N, r, p }) {
  return scrypt(String(password).normalize("NFKC"), salt, KEY_LENGTH, {
    N,
    r,
    p,
    maxmem: 128 * N * r * 2,
  });
}

export async function hashPassword(password) {
  if (typeof password !== "string" || password.length === 0) {
    throw new TypeError("password must be a non-empty string");
  }
  const salt = randomBytes(SALT_LENGTH);
  const derived = await derive(password, salt, PARAMS);
  return `${PASSWORD_HASH_PREFIX}${salt.toString("base64")}$${derived.toString("base64")}`;
}

// A malformed hash is a failed verification, never an exception: a corrupted
// row must not turn a login attempt into a 500.
export async function verifyPassword(password, stored) {
  if (typeof password !== "string" || typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 6) return false;
  const [algorithm, rawN, rawR, rawP, rawSalt, rawHash] = parts;
  if (algorithm !== ALGORITHM) return false;
  const N = Number(rawN);
  const r = Number(rawR);
  const p = Number(rawP);
  // Bound the work an attacker can force through a forged row.
  if (!Number.isInteger(N) || N < 4096 || N > 1 << 20) return false;
  if (!Number.isInteger(r) || r < 1 || r > 32) return false;
  if (!Number.isInteger(p) || p < 1 || p > 16) return false;

  let salt;
  let expected;
  try {
    salt = Buffer.from(rawSalt, "base64");
    expected = Buffer.from(rawHash, "base64");
  } catch {
    return false;
  }
  if (salt.length === 0 || expected.length === 0) return false;

  let derived;
  try {
    derived = await derive(password, salt, { N, r, p });
  } catch {
    return false;
  }
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function needsRehash(stored) {
  return typeof stored !== "string" || !stored.startsWith(PASSWORD_HASH_PREFIX);
}
