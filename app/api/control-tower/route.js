import { summarizeControlTower } from "../../../lib/control-tower/engine.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Lecture publique en lecture seule de l'instantané daté du registre NEXUS.
// Aucune donnée personnelle, aucun secret, aucun indicateur en direct.
export async function GET() {
  return Response.json(
    { status: "ok", snapshot: summarizeControlTower() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
