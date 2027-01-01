import { randomUUID } from "node:crypto";
import { jsonError, jsonOk } from "../../../../lib/http.js";
import { authenticateLeadsAdmin } from "../../../../lib/leads-admin-auth.js";
import { buildFinancialFlow } from "../../../../lib/revenue/flow.js";
import { readMeasuredRevenue } from "../../../../lib/revenue/ledger.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Read-only financial-flow snapshot for the operator. Gated by the same bearer
// token as the leads admin API because it reveals which payment paths and
// currencies are configured. The offline manual private key never reaches the
// server, so keyState is intentionally null here.
export async function GET(request) {
  const requestId = randomUUID();

  const auth = authenticateLeadsAdmin(request);
  if (!auth.ok) {
    const response = jsonError(auth.message, auth.status, requestId, auth.code);
    if (auth.status === 401) {
      response.headers.set("WWW-Authenticate", 'Bearer realm="dahka-revenue-flow"');
    }
    response.headers.set("X-Request-Id", requestId);
    return response;
  }

  // The operator view shows the real ledger amounts. An unread store stays
  // `unmeasured`, never a zero that looks like a measured result.
  const measured = await readMeasuredRevenue({ env: process.env });
  const flow = buildFinancialFlow({ env: process.env, keyState: null, measured });
  const response = jsonOk(flow);
  response.headers.set("X-Request-Id", requestId);
  return response;
}
