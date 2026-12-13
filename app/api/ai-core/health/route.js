import { getPool } from "../../../../lib/ai-core/db.js";
import { handleHealth } from "../../../../lib/ai-core/health.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return handleHealth({ getPool });
}
