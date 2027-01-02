import { AI_MODEL, AI_FALLBACK_MODELS, runAiInference } from "./ai-runtime.js";

const MAX_BODY_BYTES = 4000;
const MAX_MESSAGE_CHARS = 1500;
const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, ...extraHeaders },
  });
}

async function readLimited(request) {
  const declared = request.headers.get("content-length");
  if (declared && /^\d+$/.test(declared) && Number(declared) > MAX_BODY_BYTES) {
    throw new RangeError("payload too large");
  }
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new RangeError("payload too large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

const page = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DAHKA IA</title><style>:root{color-scheme:dark}body{font:16px system-ui;background:#101827;color:#f8fafc;max-width:760px;margin:35px auto;padding:16px}textarea,button{font:inherit;padding:12px;border-radius:10px}textarea{box-sizing:border-box;width:100%;min-height:90px;background:#1e293b;color:white;border:1px solid #64748b}button{background:#38bdf8;color:#082f49;border:0;cursor:pointer}#log{white-space:pre-wrap;overflow-wrap:anywhere;min-height:160px;background:#1e293b;padding:18px;border-radius:12px}</style></head>
<body><h1>DAHKA IA</h1><p>Assistant multilingue — français, anglais, arabe et darija algérienne.</p>
<div id="log" role="log" aria-live="polite">Bienvenue ! Pose une question.</div><form id="f"><p><label for="m">Votre message</label></p>
<textarea id="m" maxlength="1500" required></textarea><p><button id="b">Envoyer</button></p></form><small>Ne partagez pas de données sensibles.</small>
<script>const f=document.getElementById("f"),m=document.getElementById("m"),l=document.getElementById("log"),b=document.getElementById("b");f.onsubmit=async e=>{e.preventDefault();const v=m.value.trim();if(!v)return;b.disabled=true;l.textContent+="\\n\\nVous : "+v+"\\nDAHKA : réflexion…";try{const x=await fetch("/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({message:v})});const j=await x.json();l.textContent=l.textContent.replace(/DAHKA : réflexion…$/,"DAHKA : "+(j.reply||j.error||"Erreur"));if(x.ok)m.value=""}catch{l.textContent=l.textContent.replace(/DAHKA : réflexion…$/,"DAHKA : erreur réseau")}finally{b.disabled=false}};</script></body></html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        status: "ok",
        aiBinding: env.AI ? "configured" : "missing",
        chatLimiter: env.CHAT_LIMITER ? "configured" : "missing",
        inference: "not_probed",
        model: AI_MODEL,
        fallbackModels: AI_FALLBACK_MODELS,
        version: "2.2-candidate",
      });
    }

    if (url.pathname === "/" && request.method === "GET") {
      return new Response(page, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
          "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'",
        },
      });
    }

    if (url.pathname !== "/api/chat") return new Response("Not found", { status: 404 });
    if (request.method !== "POST") return json({ error: "Méthode interdite" }, 405);

    const requestId = crypto.randomUUID();
    if (request.headers.get("origin") !== url.origin) {
      return json({ error: "Origine non autorisée", requestId }, 403);
    }
    if (!String(request.headers.get("content-type") || "").includes("application/json")) {
      return json({ error: "JSON requis", requestId }, 415);
    }
    if (!env.AI || !env.CHAT_LIMITER) {
      return json({ error: "Service IA ou protection anti-abus indisponible", requestId }, 503);
    }

    const ip = request.headers.get("cf-connecting-ip") || "anonymous";
    try {
      const rate = await env.CHAT_LIMITER.limit({ key: ip });
      if (!rate.success) {
        return json({ error: "Trop de demandes. Réessayez dans une minute.", requestId }, 429, { "retry-after": "60" });
      }
    } catch (error) {
      console.error(JSON.stringify({ event: "chat_limiter_failed", requestId, errorName: error?.name || "Error" }));
      return json({ error: "Protection anti-abus temporairement indisponible", requestId }, 503);
    }

    let data;
    try {
      data = JSON.parse(await readLimited(request));
    } catch (error) {
      const status = error instanceof RangeError ? 413 : 400;
      return json({ error: status === 413 ? "Message trop long" : "Corps JSON invalide", requestId }, status);
    }

    const message = typeof data?.message === "string" ? data.message.trim() : "";
    if (!message || message.length > MAX_MESSAGE_CHARS) {
      return json({ error: "Message invalide (1 à 1500 caractères)", requestId }, 400);
    }

    const messages = [
      {
        role: "system",
        content: "Tu es DAHKA IA. Réponds dans la langue de l'utilisateur. Tu maîtrises le français, l'anglais, l'arabe standard et la darija algérienne (pas la darija marocaine). Réponds de façon utile, concise et honnête. Ne prétends jamais avoir exécuté une action sans preuve.",
      },
      { role: "user", content: message },
    ];

    try {
      const result = await runAiInference(env.AI, messages, console);
      return json({
        reply: result.reply,
        requestId,
        model: result.model,
        fallback: result.fallback,
        degraded: false,
      });
    } catch (error) {
      console.error(JSON.stringify({
        event: "workers_ai_all_models_failed",
        requestId,
        attempts: Array.isArray(error?.attempts) ? error.attempts : [],
      }));
      return json({
        error: "Service IA temporairement indisponible",
        requestId,
        degraded: true,
      }, 503);
    }
  },
};
