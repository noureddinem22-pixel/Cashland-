import { getCalcSpec } from "../../../lib/calc/specs.js";
import { calcRouteHandlers } from "../../../lib/calc/route.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

const handlers = calcRouteHandlers(getCalcSpec("commission-affiliation"));

export const GET = handlers.GET;
export const POST = handlers.POST;
