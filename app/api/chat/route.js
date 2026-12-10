import { getWorkerBaseUrl } from "../../../lib/worker-target.mjs";

export const runtime = "nodejs";

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Corps JSON invalide." }, { status: 400 }); }
  const messages = body?.messages;
  const valid = Array.isArray(messages) && messages.length >= 1 && messages.length <= 20 &&
    messages.every((message) => message && ["user", "assistant"].includes(message.role) &&
      typeof message.content === "string" && message.content.length > 0 && message.content.length <= 4000);
  if (!valid) return Response.json({ error: "Historique de conversation invalide." }, { status: 400 });

  const worker = getWorkerBaseUrl();
  if (!worker) return Response.json({
    error: "Le moteur IA de préproduction n'est pas configuré.",
    code: "PREVIEW_WORKER_NOT_CONFIGURED"
  }, { status: 503 });

  const recent = messages.slice(-8).map((message) => (message.role === "user" ? "Utilisateur" : "DAHKA") + ": " + message.content).join("\n");
  const message = recent.length > 1100 ? recent.slice(-1100) : recent;
  try {
    const upstream = await fetch(worker + "/api/chat", {
      method: "POST", headers: { "content-type": "application/json", origin: worker },
      body: JSON.stringify({ message }), cache: "no-store", signal: AbortSignal.timeout(25000)
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return Response.json(
      { error: data.message || "Le moteur IA est temporairement indisponible.", code: data.error || "UPSTREAM_ERROR" },
      { status: upstream.status === 429 ? 429 : 503 }
    );
    if (typeof data.reply !== "string") return Response.json({ error: "Reponse IA invalide." }, { status: 502 });
    return Response.json({ reply: data.reply }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Le moteur IA n'a pas repondu. Reessayez dans un instant." }, { status: 503 });
  }
}
