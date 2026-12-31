// HTTP layer for DAHKA OS identity. Dependency-injected like lib/ai-core/*: the
// route files wire the real pool, tests wire a fake one and exercise this code.
//
// Contract kept by every endpoint: same-origin, capped body, `Cache-Control:
// no-store`, and a stable `code` on failure.

import { jsonError, jsonOk, readJsonBody, HttpError } from "../http.js";
import { isSameOrigin } from "../origin.js";
import { createIdentityRepository } from "./repository.js";
import { createIdentityService } from "./service.js";
import {
  clearedSessionCookie,
  readSessionToken,
  sessionCookie,
} from "./session-cookie.js";
import { clientScope, consumeAuthAttempt, getAuthRateLimitConfig } from "./rate-limit.js";
import { isDatabaseConfigured } from "../db/connection.js";

const IDENTITY_BODY_LIMIT = 8 * 1024;

const MESSAGES = Object.freeze({
  EMAIL_REQUIRED: "L'adresse e-mail est obligatoire.",
  EMAIL_INVALID: "Cette adresse e-mail n'est pas valide.",
  EMAIL_TOO_LONG: "Cette adresse e-mail est trop longue.",
  EMAIL_TAKEN: "Un compte existe déjà avec cette adresse e-mail.",
  PASSWORD_REQUIRED: "Le mot de passe est obligatoire.",
  PASSWORD_TOO_SHORT: "Le mot de passe doit contenir au moins 12 caractères.",
  PASSWORD_TOO_LONG: "Le mot de passe est trop long.",
  PASSWORD_TOO_WEAK: "Ce mot de passe est trop courant. Choisissez-en un autre.",
  PASSWORD_CONTAINS_EMAIL: "Le mot de passe ne doit pas contenir votre adresse e-mail.",
  NAME_INVALID: "Le nom n'est pas valide.",
  NAME_TOO_LONG: "Le nom est trop long.",
  NAME_REQUIRED: "Le nom est obligatoire.",
  INVALID_CREDENTIALS: "Adresse e-mail ou mot de passe incorrect.",
  ACCOUNT_DISABLED: "Ce compte est désactivé.",
  SESSION_REQUIRED: "Authentification requise.",
  SESSION_INVALID: "Votre session a expiré. Reconnectez-vous.",
  API_KEY_LIMIT_REACHED: "Limite de clés d'API atteinte pour ce compte.",
  API_KEY_NAME_INVALID: "Le nom de la clé n'est pas valide.",
  API_KEY_ID_REQUIRED: "Identifiant de clé manquant.",
  API_KEY_NOT_FOUND: "Cette clé d'API n'existe pas ou est déjà révoquée.",
  API_KEY_INVALID: "Clé d'API invalide.",
  API_KEY_CREATION_FAILED: "La clé n'a pas pu être créée.",
  OWNER_REQUIRED: "Seul le propriétaire du compte peut inviter.",
  INVITATION_SELF: "Vous êtes déjà membre de ce compte.",
  INVITATION_TOKEN_REQUIRED: "Jeton d'invitation manquant.",
  INVITATION_NOT_FOUND: "Cette invitation n'existe pas.",
  INVITATION_ALREADY_USED: "Cette invitation a déjà été utilisée.",
  INVITATION_EXPIRED: "Cette invitation a expiré.",
  INVITATION_EMAIL_MISMATCH: "Cette invitation ne correspond pas à votre adresse e-mail.",
  SEAT_LIMIT_REACHED: "Tous les sièges de votre offre sont utilisés.",
  RATE_LIMITED: "Trop de tentatives. Réessayez dans quelques minutes.",
  CROSS_ORIGIN_FORBIDDEN: "Requête refusée : origine non autorisée.",
  REQUEST_TOO_LARGE: "Requête trop volumineuse.",
  INVALID_JSON: "Corps de requête invalide.",
  ACCOUNTS_UNAVAILABLE: "Les comptes ne sont pas disponibles sur ce déploiement.",
  ACCOUNT_STORE_ERROR: "Le stockage des comptes est momentanément indisponible.",
});

function jsonCreated(data, headers = {}) {
  return Response.json(data, {
    status: 201,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export function identityMessage(code, fallback = "Requête invalide.") {
  return MESSAGES[code] || fallback;
}

function requestIdOf(request) {
  return request?.headers?.get?.("x-request-id") || null;
}

export function createAccountHandlers({
  getPool,
  env = process.env,
  rateLimitConfig,
  now = () => new Date(),
} = {}) {
  if (typeof getPool !== "function") {
    throw new TypeError("getPool must be a function");
  }

  let cachedService = null;
  function service() {
    if (!cachedService) {
      cachedService = createIdentityService({
        repository: createIdentityRepository({ getPool }),
      });
    }
    return cachedService;
  }

  const storeConfigured = () => isDatabaseConfigured(env);

  function refuse(request, code, status) {
    return jsonError(identityMessage(code), status, requestIdOf(request), code);
  }

  async function guard(request, { bucket, maxBytes = IDENTITY_BODY_LIMIT } = {}) {
    if (!isSameOrigin(request))
      return { error: refuse(request, "CROSS_ORIGIN_FORBIDDEN", 403) };
    if (!storeConfigured())
      return { error: refuse(request, "ACCOUNTS_UNAVAILABLE", 503) };

    if (bucket) {
      const limit = await consumeAuthAttempt({
        bucket,
        scope: clientScope(request),
        config: rateLimitConfig || getAuthRateLimitConfig(env),
        now: now().getTime(),
      });
      if (!limit.allowed) {
        return {
          error: Response.json(
            {
              error: identityMessage("RATE_LIMITED"),
              code: "RATE_LIMITED",
              retryAfter: limit.retryAfter,
            },
            {
              status: 429,
              headers: {
                "Cache-Control": "no-store",
                "Retry-After": String(limit.retryAfter),
              },
            },
          ),
        };
      }
    }

    let body = {};
    if (request.method !== "GET" && request.method !== "DELETE") {
      try {
        body = await readJsonBody(request, { maxBytes });
      } catch (error) {
        const code = error instanceof HttpError ? error.code : "INVALID_JSON";
        const status = error instanceof HttpError && error.status ? error.status : 400;
        return { error: refuse(request, code, status) };
      }
    }
    return { body };
  }

  function respond(request, result, { cookie } = {}) {
    if (!result.ok) {
      return jsonError(
        identityMessage(result.code),
        result.status || 400,
        requestIdOf(request),
        result.code,
        result.seats === undefined ? {} : { seats: result.seats },
      );
    }
    const headers = {};
    if (cookie) headers["Set-Cookie"] = cookie;
    return jsonOk(result.payload ?? result, headers);
  }

  async function run(request, work) {
    try {
      return await work();
    } catch {
      // A database outage must not leak the driver message or turn into a 500
      // with a stack trace in the body.
      return refuse(request, "ACCOUNT_STORE_ERROR", 503);
    }
  }

  const handlers = {
    async register(request) {
      const gate = await guard(request, { bucket: "register" });
      if (gate.error) return gate.error;
      return run(request, async () => {
        const result = await service().register({
          email: gate.body?.email,
          password: gate.body?.password,
          displayName: gate.body?.displayName ?? gate.body?.name,
          userAgent: request.headers.get("user-agent") || "",
        });
        if (!result.ok) return respond(request, result);
        return jsonCreated(
          { user: result.user },
          { "Set-Cookie": sessionCookie(result.session.token) },
        );
      });
    },

    async login(request) {
      const gate = await guard(request, { bucket: "login" });
      if (gate.error) return gate.error;
      return run(request, async () => {
        const result = await service().login({
          email: gate.body?.email,
          password: gate.body?.password,
          userAgent: request.headers.get("user-agent") || "",
        });
        if (!result.ok) return respond(request, result);
        return jsonOk(
          { user: result.user },
          { "Set-Cookie": sessionCookie(result.session.token) },
        );
      });
    },

    async logout(request) {
      const gate = await guard(request);
      if (gate.error) return gate.error;
      return run(request, async () => {
        await service().logout({ token: readSessionToken(request) });
        return jsonOk({ ok: true }, { "Set-Cookie": clearedSessionCookie() });
      });
    },

    async session(request) {
      const gate = await guard(request);
      if (gate.error) return gate.error;
      return run(request, async () => {
        const result = await service().currentUser({ token: readSessionToken(request) });
        if (!result.ok) return respond(request, result);
        return jsonOk({ user: result.user });
      });
    },

    async listApiKeys(request) {
      const gate = await guard(request);
      if (gate.error) return gate.error;
      return run(request, async () => {
        const result = await service().listApiKeys({ token: readSessionToken(request) });
        if (!result.ok) return respond(request, result);
        return jsonOk({ keys: result.keys });
      });
    },

    async createApiKey(request) {
      const gate = await guard(request, { bucket: "api-key" });
      if (gate.error) return gate.error;
      return run(request, async () => {
        const result = await service().createApiKey({
          token: readSessionToken(request),
          name: gate.body?.name,
        });
        if (!result.ok) return respond(request, result);
        return jsonCreated({ key: result.key, apiKey: result.apiKey });
      });
    },

    async revokeApiKey(request, { id } = {}) {
      const gate = await guard(request);
      if (gate.error) return gate.error;
      return run(request, async () => {
        const result = await service().revokeApiKey({
          token: readSessionToken(request),
          id,
        });
        if (!result.ok) return respond(request, result);
        return jsonOk({ revoked: true });
      });
    },

    async listMembers(request) {
      const gate = await guard(request);
      if (gate.error) return gate.error;
      return run(request, async () => {
        const result = await service().listMembers({ token: readSessionToken(request) });
        if (!result.ok) return respond(request, result);
        return jsonOk({ members: result.members, seats: result.seats });
      });
    },

    async invite(request) {
      const gate = await guard(request, { bucket: "invite" });
      if (gate.error) return gate.error;
      return run(request, async () => {
        const result = await service().invite({
          token: readSessionToken(request),
          email: gate.body?.email,
        });
        if (!result.ok) return respond(request, result);
        return jsonCreated({
          invitation: result.invitation,
          // No mail transport is enabled by default: the owner forwards it.
          inviteUrl: `/compte/invitation/${result.inviteToken}`,
        });
      });
    },

    async acceptInvitation(request) {
      const gate = await guard(request, { bucket: "invite-accept" });
      if (gate.error) return gate.error;
      return run(request, async () => {
        const result = await service().acceptInvitation({
          token: readSessionToken(request),
          inviteToken: gate.body?.token,
        });
        if (!result.ok) return respond(request, result);
        return jsonOk({ account: result.account });
      });
    },
  };

  return handlers;
}
