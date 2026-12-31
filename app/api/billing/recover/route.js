import { randomUUID } from "node:crypto";
import { getAccountsPool } from "../../../../lib/accounts/db.js";
import { isAccountsEnabled } from "../../../../lib/accounts/flags.js";
import {
  buildRecoveryEmail,
  buildRecoveryLink,
  createRecoveryToken,
  normalizeRecoveryLocale,
  recoveryCooldownStart,
  recoveryExpiry,
} from "../../../../lib/accounts/recovery.js";
import { createAccountsRepository } from "../../../../lib/accounts/repository.js";
import { getEmailConfig } from "../../../../lib/email/config.js";
import { sendEmail } from "../../../../lib/email/notifications.js";
import { HttpError, jsonError, jsonOk, readJsonBody } from "../../../../lib/http.js";
import { isSameOrigin } from "../../../../lib/origin.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function createRecoveryRequestHandler({
  env = process.env,
  getPool = getAccountsPool,
  repository = null,
  deliver = sendEmail,
  now = Date.now,
} = {}) {
  return async function POST(request) {
    const requestId = randomUUID();

    if (!isSameOrigin(request)) {
      return jsonError(
        "Origine de la requête non autorisée.",
        403,
        requestId,
        "CROSS_ORIGIN_FORBIDDEN",
      );
    }

    let body;
    try {
      body = await readJsonBody(request);
    } catch (error) {
      if (error instanceof HttpError) {
        return jsonError(error.message, error.status, requestId, error.code);
      }
      return jsonError("Requête invalide.", 400, requestId, "INVALID_JSON");
    }

    const email = String(body?.email || "")
      .trim()
      .toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      return jsonError("Adresse e-mail invalide.", 400, requestId, "INVALID_EMAIL");
    }

    const emailConfig = getEmailConfig(env);
    const siteUrl = String(env.SITE_URL || env.BILLING_SITE_URL || "").trim();
    if (!isAccountsEnabled(env) || !emailConfig.configured || !siteUrl) {
      return jsonError(
        "La récupération automatique n'est pas disponible.",
        503,
        requestId,
        "RECOVERY_NOT_CONFIGURED",
      );
    }

    const locale = normalizeRecoveryLocale(body?.locale || env.BILLING_DEFAULT_LOCALE);

    try {
      const repo = repository || createAccountsRepository({ getPool });
      const customers = await repo.findCustomersByEmail({ email });

      // Every branch answers identically: a caller cannot learn from the
      // response whether this address has an account.
      for (const customer of customers) {
        const recent = await repo.hasRecentRecoveryToken({
          customerId: customer.id,
          since: recoveryCooldownStart(now()),
        });
        if (recent) continue;

        const { token, tokenHash } = createRecoveryToken();
        await repo.createRecoveryToken({
          customerId: customer.id,
          tokenHash,
          expiresAt: recoveryExpiry(now()),
        });

        const mail = buildRecoveryEmail({
          locale,
          link: buildRecoveryLink({ siteUrl, token }),
        });
        await deliver({
          payload: {
            to: customer.email,
            from: emailConfig.from,
            subject: mail.subject,
            text: mail.text,
            template: "access_recovery",
            locale,
            metadata: { customerId: customer.id },
          },
          config: emailConfig,
        });
      }

      return jsonOk({ status: "accepted" });
    } catch {
      // A store or delivery failure is infrastructure, not a signal about the
      // address, so reporting it does not leak account existence.
      return jsonError(
        "La récupération est momentanément indisponible.",
        503,
        requestId,
        "RECOVERY_UNAVAILABLE",
      );
    }
  };
}

export const POST = createRecoveryRequestHandler();
