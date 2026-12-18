import { createCrmHandlers } from "../../../lib/crm/handlers.js";
import { getCrmPool } from "../../../lib/crm/db.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

const handlers = createCrmHandlers({ getPool: getCrmPool });

export const GET = handlers.GET;
export const POST = handlers.POST;
