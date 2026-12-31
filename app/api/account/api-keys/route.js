import { getAccountsPool } from "../../../../lib/accounts/db.js";
import { createAccountHandlers } from "../../../../lib/identity/handlers.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handlers = createAccountHandlers({ getPool: getAccountsPool });

export const GET = handlers.listApiKeys;
export const POST = handlers.createApiKey;
