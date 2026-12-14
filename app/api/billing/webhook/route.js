import { createBillingWebhookHandler } from "../../../../lib/billing/webhook-handler.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

export const POST = createBillingWebhookHandler();
