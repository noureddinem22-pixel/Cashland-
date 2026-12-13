import { handleInference } from "../../../../lib/ai-core/inference.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  return handleInference(request);
}
