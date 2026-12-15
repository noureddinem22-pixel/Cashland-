import { getAccountsPool } from "../accounts/db.js";
import { isAccountsEnabled } from "../accounts/flags.js";
import { projectPolarEvent } from "../accounts/projection.js";
import { createAccountsRepository } from "../accounts/repository.js";
import { notifyPolarEvent } from "../email/notifications.js";
import { getBillingConfig } from "./config.js";
import { claimWebhookEvent } from "./event-store.js";
import { verifyWebhookSignature } from "./polar.js";

const MAX_BODY_BYTES = 64 * 1024;

function json(status, body) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function createBillingWebhookHandler({
  env = process.env,
  getPool = getAccountsPool,
} = {}) {
  return async function POST(request) {
    const config = getBillingConfig(env);
    if (config.provider !== "polar" || !config.polarWebhookSecret) {
      return json(503, { error: "BILLING_WEBHOOK_NOT_CONFIGURED" });
    }

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      return json(413, { error: "REQUEST_TOO_LARGE" });
    }

    const valid = verifyWebhookSignature({
      rawBody,
      headers: request.headers,
      secret: config.polarWebhookSecret,
    });
    if (!valid) return json(401, { error: "INVALID_SIGNATURE" });

    let event;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return json(400, { error: "INVALID_JSON" });
    }

    const eventId =
      request.headers.get("webhook-id") ||
      (typeof event?.id === "string" ? event.id : "");
    const eventType =
      typeof event?.type === "string" && event.type ? event.type : "unknown";

    console.info("polar webhook", { type: eventType, id: eventId || null });

    // Without the accounts runtime the handler stays an audit trail. Email is
    // still best effort, deduplicated through Upstash when it is configured.
    if (!isAccountsEnabled(env)) {
      if (eventId) {
        const claim = await claimWebhookEvent({ eventId, env });
        if (claim.duplicate) {
          return json(202, { received: true, duplicate: true });
        }
      }
      let notification = { status: "skipped", reason: "missing_event_id" };
      if (eventId) {
        try {
          notification = await notifyPolarEvent({
            event,
            env,
            billingConfig: config,
          });
        } catch {
          notification = { status: "failed", reason: "builder_error" };
        }
      }
      return json(202, {
        received: true,
        ...(notification.status === "skipped"
          ? {}
          : { email: notification.status }),
      });
    }

    if (!eventId) return json(400, { error: "INVALID_EVENT_ID" });

    try {
      const repository = createAccountsRepository({ getPool });
      const stored = await repository.recordWebhookEvent({
        id: eventId,
        type: eventType,
        payload: event,
      });

      let projected = false;
      try {
        projected = (await projectPolarEvent({ repository, event })).projected;
      } catch {
        // Projection is best effort: the provider stays the source of truth and
        // a valid delivery must not loop because one mapping failed.
        console.error("polar webhook projection failed", { eventId });
      }

      if (!stored) {
        return json(202, { received: true, duplicate: true, projected });
      }

      let notification = { status: "failed" };
      try {
        notification = await notifyPolarEvent({
          event,
          env,
          billingConfig: config,
        });
      } catch {
        console.error("polar webhook email failed", { eventId });
      }

      return json(202, {
        received: true,
        duplicate: false,
        projected,
        ...(notification.status === "skipped"
          ? {}
          : { email: notification.status }),
      });
    } catch {
      // A 5xx makes the provider retry. The insert is idempotent on webhook-id.
      return json(503, { error: "WEBHOOK_STORE_UNAVAILABLE" });
    }
  };
}
