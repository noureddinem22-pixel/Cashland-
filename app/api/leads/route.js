import { randomUUID } from "node:crypto";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
import { getLeadsConfig, normalizeLead } from "../../../lib/leads.js";
import { checkLeadRateLimit, extractClientIp } from "../../../lib/leads-rate-limit.js";
import { insertServiceLead, markServiceLeadForwarded } from "../../../lib/leads-store.js";
import { isSameOrigin } from "../../../lib/origin.js";

export const runtime = "nodejs";
// Une base morte ne doit pas retarder une commande. Le stockage est un confort ;
// l'envoi au propriétaire est le revenu. On borne donc l'écriture, jamais l'envoi.
export const LEAD_STORAGE_BUDGET_MS = 2500;
export const dynamic = "force-dynamic";
export const maxDuration = 45;

const TIMEOUT_MS = 5000;

async function forwardLeadWebhook(config, payload) {
  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(config.token ? { authorization: `Bearer ${config.token}` } : {}),
    },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`LEADS_HTTP_${response.status}`);
  }
}

function withStorageBudget(promise) {
  let timer;
  const budget = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error("lead storage budget exceeded");
      error.name = "LeadStorageTimeout";
      error.code = "LEAD_STORAGE_TIMEOUT";
      reject(error);
    }, LEAD_STORAGE_BUDGET_MS);
  });
  // The insert may still settle after the budget: swallow it so a dead pool
  // cannot surface as an unhandled rejection.
  promise.catch(() => {});
  return Promise.race([promise, budget]).finally(() => clearTimeout(timer));
}

export async function POST(request) {
  const requestId = randomUUID();

  if (!isSameOrigin(request)) {
    return jsonError(
      "Origine de la requête non autorisée.",
      403,
      requestId,
      "CROSS_ORIGIN_FORBIDDEN",
    );
  }

  const rate = await checkLeadRateLimit({ ip: extractClientIp(request) });
  if (!rate.allowed) {
    const response = jsonError(
      "Trop de demandes envoyées. Réessayez dans quelques minutes.",
      429,
      requestId,
      "LEAD_RATE_LIMITED",
      { retryAfterSeconds: rate.retryAfterSeconds },
    );
    response.headers.set("Retry-After", String(rate.retryAfterSeconds));
    return response;
  }

  let body;
  try {
    body = await readJsonBody(request, { maxBytes: 8 * 1024 });
  } catch (error) {
    if (error?.code === "REQUEST_TOO_LARGE") {
      return jsonError(
        "Corps de requête trop volumineux.",
        413,
        requestId,
        "REQUEST_TOO_LARGE",
      );
    }
    return jsonError("Corps JSON invalide.", 400, requestId, "INVALID_JSON");
  }

  const result = normalizeLead(body);
  if (result.spam) {
    return jsonOk({ ok: true }, { "X-Request-Id": requestId });
  }
  if (!result.ok) {
    return jsonError("Demande incomplète.", 400, requestId, "INVALID_LEAD", {
      fields: result.errors,
    });
  }

  const config = getLeadsConfig();
  if (!config.configured) {
    return jsonError(
      "La prise de contact n'est pas encore configurée.",
      503,
      requestId,
      "LEADS_NOT_CONFIGURED",
    );
  }

  const source = result.lead.plan === "service" ? "dahka-services" : "dahka-pricing";
  const submittedAt = new Date().toISOString();

  if (config.databaseConfigured) {
    let saved = null;
    try {
      saved = await withStorageBudget(
        insertServiceLead(result.lead, { source, forwarded: false }),
      );
    } catch (error) {
      console.error("lead storage failed", requestId, {
        plan: result.lead.plan,
        type: error?.name || "Error",
        code: typeof error?.code === "string" ? error.code : undefined,
      });
      if (!config.webhookConfigured) {
        return jsonError(
          "Impossible d'enregistrer la demande.",
          502,
          requestId,
          "LEAD_STORAGE_FAILED",
        );
      }
    }

    let forwarded = false;
    if (config.webhookConfigured) {
      try {
        await forwardLeadWebhook(config, {
          source,
          submittedAt,
          ...(saved?.reference ? { reference: saved.reference } : {}),
          ...result.lead,
        });
        forwarded = true;
        if (saved?.reference) {
          await markServiceLeadForwarded(saved.reference, true).catch(() => {});
        }
      } catch (error) {
        console.error("lead webhook delivery failed", requestId, {
          plan: result.lead.plan,
          stored: Boolean(saved),
          type: error?.name || "Error",
        });
        if (!saved) {
          return jsonError(
            "Impossible d'envoyer la demande.",
            502,
            requestId,
            "LEAD_DELIVERY_FAILED",
          );
        }
      }
    }

    if (saved) {
      return Response.json(
        {
          ok: true,
          stored: true,
          reference: saved.reference,
          status: saved.status,
          forwarded,
        },
        {
          status: 201,
          headers: {
            "Cache-Control": "no-store",
            "X-Request-Id": requestId,
          },
        },
      );
    }

    return jsonOk(
      { ok: true, stored: false, forwarded: true },
      { "X-Request-Id": requestId },
    );
  }

  try {
    await forwardLeadWebhook(config, {
      source,
      submittedAt,
      ...result.lead,
    });
    return jsonOk(
      { ok: true, stored: false, forwarded: true },
      { "X-Request-Id": requestId },
    );
  } catch (error) {
    console.error("lead delivery failed", requestId, {
      plan: result.lead.plan,
      type: error?.name || "Error",
    });
    return jsonError(
      "Impossible d'envoyer la demande.",
      502,
      requestId,
      "LEAD_DELIVERY_FAILED",
    );
  }
}
