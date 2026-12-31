import { randomUUID, timingSafeEqual } from "node:crypto";
import { getAccountsPool } from "../../../../lib/accounts/db.js";
import { isAccountsEnabled } from "../../../../lib/accounts/flags.js";
import { createAccountsRepository } from "../../../../lib/accounts/repository.js";
import { getBillingConfig } from "../../../../lib/billing/config.js";
import { getEmailConfig } from "../../../../lib/email/config.js";
import { renderEmail } from "../../../../lib/email/messages.js";
import { sendEmail } from "../../../../lib/email/notifications.js";
import { jsonError, jsonOk } from "../../../../lib/http.js";
import {
  getQstashConfig,
  verifyQstashSignature,
} from "../../../../lib/qstash/signature.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

const COOLDOWN_HOURS = 72;
const BATCH_LIMIT = 25;

function bearerMatches(request, secret) {
  const header = request.headers.get("authorization") || "";
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}

export function createDunningHandler({
  env = process.env,
  repository = null,
  send = sendEmail,
} = {}) {
  return async function GET(request) {
    const requestId = randomUUID();
    const deny = (message, status, code) => {
      const response = jsonError(message, status, requestId, code);
      response.headers.set("X-Request-Id", requestId);
      return response;
    };

    // Two accepted callers: a scheduler holding CRON_SECRET, or QStash proving
    // itself with a signed JWT. The QStash path only exists when its signing keys
    // are configured, and a bad signature never falls back to the bearer path.
    const signature = request.headers.get("upstash-signature");
    if (getQstashConfig(env).configured && signature) {
      const body = await request.text().catch(() => "");
      const verdict = verifyQstashSignature({ signature, body, url: request.url, env });
      if (!verdict.ok) {
        return deny("Signature QStash invalide.", 401, verdict.code);
      }
    } else {
      const secret = (env.CRON_SECRET || "").trim();
      if (secret.length < 16) {
        return deny(
          "CRON_SECRET n'est pas configuré (16 caractères minimum).",
          503,
          "CRON_NOT_CONFIGURED",
        );
      }
      if (!bearerMatches(request, secret)) {
        return deny("Authentification cron invalide.", 401, "UNAUTHORIZED");
      }
    }
    if (!isAccountsEnabled(env)) {
      return deny(
        "Le registre des abonnements n'est pas activé (ACCOUNTS_ENABLED + DATABASE_URL).",
        503,
        "ACCOUNTS_DISABLED",
      );
    }

    const emailConfig = getEmailConfig(env);
    if (!emailConfig.configured) {
      return deny(
        "Les e-mails ne sont pas activés (EMAILS_ENABLED, EMAIL_WEBHOOK_URL, EMAIL_FROM).",
        503,
        "EMAILS_DISABLED",
      );
    }

    const repo = repository ?? createAccountsRepository({ getPool: getAccountsPool });
    const billing = getBillingConfig(env);
    const pricingUrl = `${billing.siteUrl}/pricing`;

    let rows;
    try {
      rows = await repo.listSubscriptionsDueForDunning({
        cooldownHours: COOLDOWN_HOURS,
        limit: BATCH_LIMIT,
      });
    } catch {
      return deny(
        "Le registre des abonnements est indisponible.",
        503,
        "DUNNING_STORE_UNAVAILABLE",
      );
    }

    let sent = 0;
    let failed = 0;
    let skipped = 0;
    for (const row of rows) {
      const rendered = renderEmail({
        template: "payment_failed",
        locale: null,
        data: {
          graceDays: billing.graceDays,
          pricingUrl,
          salesEmail: emailConfig.replyTo,
        },
      });
      if (!rendered) {
        skipped += 1;
        continue;
      }
      const payload = {
        to: row.email,
        from: emailConfig.from,
        subject: rendered.subject,
        text: rendered.text,
        template: "payment_failed",
        locale: rendered.locale,
        metadata: {
          provider: row.provider,
          subscriptionId: row.provider_subscription_id,
          source: "dunning_cron",
        },
      };
      let outcome;
      try {
        outcome = await send({ payload, config: emailConfig });
      } catch {
        outcome = { status: "failed" };
      }
      if (outcome?.status === "sent") {
        sent += 1;
        await repo
          .markDunningSent({
            provider: row.provider,
            providerSubscriptionId: row.provider_subscription_id,
          })
          .catch(() => {});
      } else if (outcome?.status === "skipped") {
        skipped += 1;
      } else {
        failed += 1;
      }
    }

    const response = jsonOk({
      candidates: rows.length,
      sent,
      failed,
      skipped,
      cooldownHours: COOLDOWN_HOURS,
      batchLimit: BATCH_LIMIT,
    });
    response.headers.set("X-Request-Id", requestId);
    return response;
  };
}

export const GET = createDunningHandler();
