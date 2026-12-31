import { getAccountsPool } from "../../../../../lib/accounts/db.js";
import { createAccountHandlers } from "../../../../../lib/identity/handlers.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handlers = createAccountHandlers({ getPool: getAccountsPool });

export async function DELETE(request, context) {
  const { id } = await context.params;
  return handlers.revokeApiKey(request, { id });
}
