import { randomUUID } from "node:crypto";

import { getAccountsPool } from "../../../../lib/accounts/db.js";
import { isAccountsEnabled } from "../../../../lib/accounts/flags.js";
import { createAccountsRepository } from "../../../../lib/accounts/repository.js";
import { summarizeFinance } from "../../../../lib/finance/summary.js";
import { jsonError, jsonOk } from "../../../../lib/http.js";
import { authenticateLeadsAdmin } from "../../../../lib/leads-admin-auth.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function createFinanceSummaryHandler({
  env = process.env,
  repository = null,
} = {}) {
  return async function GET(request) {
    const requestId = randomUUID();

    const auth = authenticateLeadsAdmin(request, env);
    if (!auth.ok) {
      const response = jsonError(auth.message, auth.status, requestId, auth.code);
      if (auth.status === 401) {
        response.headers.set("WWW-Authenticate", 'Bearer realm="dahka-finance"');
      }
      response.headers.set("X-Request-Id", requestId);
      return response;
    }

    let repo = repository;
    if (!repo) {
      if (!isAccountsEnabled(env)) {
        const response = jsonError(
          "Le registre financier n'est pas activé (ACCOUNTS_ENABLED + DATABASE_URL).",
          503,
          requestId,
          "FINANCE_NOT_CONFIGURED",
        );
        response.headers.set("X-Request-Id", requestId);
        return response;
      }
      repo = createAccountsRepository({ getPool: getAccountsPool });
    }

    try {
      const [invoices, refunds, subscriptionCounts] = await Promise.all([
        repo.listInvoices({}),
        repo.listRefunds({}),
        repo.countSubscriptionsByStatus(),
      ]);
      const subscriptions = subscriptionCounts.flatMap((row) =>
        Array.from({ length: Number(row.count) || 0 }, () => ({
          status: row.status,
        })),
      );
      const summary = summarizeFinance({ invoices, refunds, subscriptions });
      const response = jsonOk({ ...summary, generatedAt: new Date().toISOString() });
      response.headers.set("X-Request-Id", requestId);
      return response;
    } catch {
      const response = jsonError(
        "Le registre financier est indisponible.",
        503,
        requestId,
        "FINANCE_STORE_UNAVAILABLE",
      );
      response.headers.set("X-Request-Id", requestId);
      return response;
    }
  };
}

export const GET = createFinanceSummaryHandler();
