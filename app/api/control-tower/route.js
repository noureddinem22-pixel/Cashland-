import { summarizeControlTower } from "../../../lib/control-tower/engine.js";
import { buildGoogleEntity } from "../../../lib/control-tower/google-entity.js";
import { planMarketLaunch } from "../../../lib/billing/markets.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Lecture publique en lecture seule de l'instantané daté du registre NEXUS.
// Aucune donnée personnelle, aucun secret, aucun indicateur en direct.
export async function GET() {
  const google = buildGoogleEntity({ env: process.env });
  const markets = planMarketLaunch({ env: process.env });
  return Response.json(
    {
      status: "ok",
      snapshot: summarizeControlTower(),
      google,
      markets: {
        summary: markets.summary,
        byWave: markets.byWave,
        firstMarket: markets.firstMarket,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
