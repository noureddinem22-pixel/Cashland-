import { getBillingConfig } from "../../../../lib/billing/config.js";
import { verifyWebhookSignature } from "../../../../lib/billing/polar.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

const MAX_BODY_BYTES = 64 * 1024;

export async function POST(request) {
  const config = getBillingConfig();
  if (config.provider !== "polar" || !config.polarWebhookSecret) {
    return Response.json(
      { error: "BILLING_WEBHOOK_NOT_CONFIGURED" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return Response.json(
      { error: "REQUEST_TOO_LARGE" },
      { status: 413, headers: { "Cache-Control": "no-store" } }
    );
  }

  const valid = verifyWebhookSignature({
    rawBody,
    headers: request.headers,
    secret: config.polarWebhookSecret,
  });
  if (!valid) {
    return Response.json(
      { error: "INVALID_SIGNATURE" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return Response.json(
      { error: "INVALID_JSON" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  // Entitlements are cookie-based today, so the webhook is an audit trail.
  // Persisting customer state here becomes the source of truth once accounts
  // and a database exist.
  console.info("polar webhook", {
    type: event?.type || "unknown",
    id: event?.data?.id || null,
  });

  return Response.json(
    { received: true },
    { status: 202, headers: { "Cache-Control": "no-store" } }
  );
}
