import { getAccountsPool } from "../../../../lib/accounts/db.js";
import { createApiUsageHandler } from "../../../../lib/api-products/usage-handler.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handlers = createApiUsageHandler({ getPool: getAccountsPool });

export const GET = handlers.usage;
