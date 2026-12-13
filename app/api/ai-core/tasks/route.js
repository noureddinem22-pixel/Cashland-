import { getPool } from "../../../../lib/ai-core/db.js";
import { createTasksHandlers } from "../../../../lib/ai-core/tasks.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handlers = createTasksHandlers({ getPool });

export const POST = handlers.POST;
export const GET = handlers.GET;
