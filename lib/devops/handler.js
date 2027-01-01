import { isSameOrigin } from "../origin.js";
import { summarizeDevops } from "./engine.js";
import {
  DevopsConfigError,
  collectDevopsObservations,
  readDevopsConfig,
} from "./github.js";

const NO_STORE = { "Cache-Control": "no-store" };

function json(payload, status = 200) {
  return Response.json(payload, { status, headers: NO_STORE });
}

// Read-only DevOps snapshot. Dependency-injected so tests exercise the real
// handler with a fake fetch instead of mocking the route module.
export function createDevopsHandler({
  env = process.env,
  fetchImpl = globalThis.fetch,
  now = () => Date.now(),
} = {}) {
  return async function GET(request) {
    if (!isSameOrigin(request)) {
      return json({ status: "error", code: "CROSS_ORIGIN_FORBIDDEN" }, 403);
    }

    let config;
    try {
      config = readDevopsConfig(env);
    } catch (error) {
      if (error instanceof DevopsConfigError) {
        return json({ status: "error", code: "DEVOPS_REPOS_INVALID" }, 500);
      }
      throw error;
    }

    if (!config.configured) {
      return json({ status: "ok", summary: summarizeDevops({ configured: false }) });
    }

    const observations = await collectDevopsObservations({
      config,
      fetchImpl,
      now: now(),
    });

    const summary = summarizeDevops(observations, { now: now() });

    // A total failure must not read as a healthy estate.
    if (summary.counts.repos > 0 && summary.counts.unverified === summary.counts.repos) {
      return json({ status: "error", code: "GITHUB_UPSTREAM_ERROR", summary }, 502);
    }

    return json({ status: "ok", summary });
  };
}
