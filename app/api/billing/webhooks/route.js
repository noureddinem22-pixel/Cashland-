import { getAccountsPool } from "../../../../lib/accounts/db.js";
import { isAccountsEnabled } from "../../../../lib/accounts/flags.js";
import { projectStripeEvent } from "../../../../lib/accounts/projection.js";
import { createAccountsRepository } from "../../../../lib/accounts/repository.js";
import { getBillingConfig } from "../../../../lib/billing/config.js";
import { claimWebhookEvent } from "../../../../lib/billing/event-store.js";
import { verifyAndMapWebhook } from "../../../../lib/billing/webhooks.js";
import { notifyStripeEvent } from "../../../../lib/email/notifications.js";
import { jsonError, jsonOk } from "../../../../lib/http.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

const MAX_WEBHOOK_BYTES = 64 * 1024;

async function readRawBody(request) {
  const declared = request.headers.get("content-length");
  if (declared && /^\d+$/.test(declared) && Number(declared) > MAX_WEBHOOK_BYTES) {
    return { error: "REQUEST_TOO_LARGE" };
  }
  const text = await request.text();
  if (Buffer.byteLength(text, "utf8") > MAX_WEBHOOK_BYTES) {
    return { error: "REQUEST_TOO_LARGE" };
  }
  return { text };
}

export function createStripeWebhookHandler({
  env = process.env,
  getPool = getAccountsPool,
} = {}) {
  return async function POST(request) {
    const config = getBillingConfig(env);
    if (!config.webhookReady) {
      return jsonError(
        "Le webhook Stripe n'est pas configuré.",
        503,
        null,
        "WEBHOOK_NOT_CONFIGURED"
      );
    }

    const body = await readRawBody(request);
    if (body.error) {
      return jsonError(
        "Corps de webhook trop volumineux.",
        413,
        null,
        body.error
      );
    }

    const verified = verifyAndMapWebhook({
      payload: body.text,
      signatureHeader: request.headers.get("stripe-signature") || "",
      secret: config.webhookSecret,
      graceDays: config.graceDays,
    });
    if (!verified.ok) {
      return jsonError(
        "Signature de webhook invalide.",
        400,
        null,
        verified.code,
        verified.reason ? { reason: verified.reason } : {}
      );
    }

    // Durable audit trail and projection when the accounts runtime is on. Both
    // writes are idempotent, so a replay only costs a few no-op statements.
    let persisted = null;
    let projected = null;
    if (isAccountsEnabled(env)) {
      const repository = createAccountsRepository({ getPool });
      try {
        persisted = await repository.recordWebhookEvent({
          id: verified.event.id,
          type: verified.event.type,
          payload: verified.event,
        });
      } catch {
        persisted = false;
        console.error("billing webhook persistence failed", {
          eventId: verified.event.id,
        });
      }
      try {
        projected = (
          await projectStripeEvent({
            repository,
            event: verified.event,
            mapped: verified.result,
          })
        ).projected;
      } catch {
        projected = false;
        console.error("billing webhook projection failed", {
          eventId: verified.event.id,
        });
      }
    }

    const claim = await claimWebhookEvent({ eventId: verified.event.id, env });
    if (claim.duplicate) {
      return jsonOk({ received: true, duplicate: true });
    }
    if (claim.configured && claim.degraded) {
      console.warn("billing webhook store degraded", {
        eventId: verified.event.id,
        type: verified.event.type,
      });
    }

    let notification = { status: "failed" };
    try {
      notification = await notifyStripeEvent({
        event: verified.event,
        mapped: verified.result,
        env,
        billingConfig: config,
      });
    } catch {
      console.error("billing webhook email failed", {
        eventId: verified.event.id,
      });
    }

    console.info("billing webhook received", {
      eventId: verified.event.id,
      type: verified.event.type,
      action: verified.result.action,
      email: notification.status,
    });

    return jsonOk({
      received: true,
      duplicate: false,
      action: verified.result.action,
      store: claim.configured ? (claim.degraded ? "degraded" : "ok") : "unconfigured",
      ...(notification.status === "skipped"
        ? {}
        : { email: notification.status }),
      ...(persisted === null ? {} : { persisted }),
      ...(projected === null ? {} : { projected }),
    });
  };
}

export const POST = createStripeWebhookHandler();
