// Session cookie for DAHKA OS. The cookie carries the raw token; the database
// only knows its SHA-256 digest. HttpOnly keeps it away from scripts, SameSite
// Lax keeps it off cross-site POSTs, Secure is on outside development.

import { readCookie, serializeCookie } from "../cookies.js";
import { SESSION_TTL_DAYS } from "./policy.js";

export const SESSION_COOKIE = "dahka_session";

export function sessionCookie(token, { secure } = {}) {
  return serializeCookie(SESSION_COOKIE, token, {
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
    path: "/",
    httpOnly: true,
    sameSite: "Lax",
    ...(secure === undefined ? {} : { secure }),
  });
}

export function clearedSessionCookie({ secure } = {}) {
  return serializeCookie(SESSION_COOKIE, "", {
    maxAge: 0,
    path: "/",
    httpOnly: true,
    sameSite: "Lax",
    ...(secure === undefined ? {} : { secure }),
  });
}

export function readSessionToken(request) {
  const value = readCookie(request, SESSION_COOKIE);
  if (!value) return "";
  // A cookie is untrusted input: the token alphabet is base64url only.
  return /^[A-Za-z0-9_-]{20,128}$/.test(value) ? value : "";
}
