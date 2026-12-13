import registry from "../../../../config/ai-core/agents.json";
import {
  buildAgentsPayload,
  isValidRegistry,
} from "../../../../lib/ai-core/registry.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isValidRegistry(registry)) {
    return Response.json(
      { status: "error", code: "INVALID_AGENT_REGISTRY" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
  return Response.json(buildAgentsPayload(registry), {
    headers: { "Cache-Control": "no-store" },
  });
}
