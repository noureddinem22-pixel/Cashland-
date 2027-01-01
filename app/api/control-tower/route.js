import { summarizeControlTower } from "../../../lib/control-tower/engine.js";
import { buildGoogleEntity } from "../../../lib/control-tower/google-entity.js";
import { planMarketLaunch } from "../../../lib/billing/markets.js";
import { readMeasuredRevenue } from "../../../lib/revenue/ledger.js";
import { publicRevenueView } from "../../../lib/revenue/measured.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Lecture publique en lecture seule de l'instantané daté du registre NEXUS.
// Aucune donnée personnelle, aucun secret, aucun indicateur en direct.
// Les revenus viennent du registre de facturation ; les montants ne sont publiés
// que si le propriétaire l'a explicitement demandé (REVENUE_PUBLIC=true).
export async function GET() {
  const google = buildGoogleEntity({ env: process.env });
  const markets = planMarketLaunch({ env: process.env });
  const measured = await readMeasuredRevenue({ env: process.env });
  const revenue = publicRevenueView(measured, {
    exposeAmounts: process.env.REVENUE_PUBLIC === "true",
  });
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
      revenue,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
