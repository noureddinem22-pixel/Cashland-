import { completeChat, resolveGatewayProviders } from "./gateway.js";

// The public chat keeps the Cloudflare Worker as its engine. When the Worker
// answers with an error — Workers AI quota exhausted, model renamed, binding
// down — the provider-neutral gateway that already serves the AI Core can answer
// instead, so a daily quota reset does not become a full outage. Without a
// configured fallback this returns null and the route keeps its own failure.
export function fallbackProviders(env = process.env) {
  return resolveGatewayProviders(env).filter(
    (provider) => provider.configured && provider.name !== "cloudflare-worker",
  );
}

export async function chatFallback({
  messages,
  env = process.env,
  fetchImpl,
  timeoutMs = 20000,
} = {}) {
  const providers = fallbackProviders(env);
  if (providers.length === 0) return null;
  try {
    const result = await completeChat({ messages, providers, env, fetchImpl, timeoutMs });
    if (!result?.reply || typeof result.reply !== "string") return null;
    return { reply: result.reply, provider: result.provider };
  } catch {
    return null;
  }
}
