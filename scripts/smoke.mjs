#!/usr/bin/env node
const args = process.argv.slice(2);

function argument(name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
}

const baseUrl = argument(
  "--base-url",
  process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000",
).replace(/\/$/, "");
const withChat = args.includes("--chat");
const timeoutMs = Number(argument("--timeout", "30000"));

async function fetchJson(pathname, options = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text.slice(0, 300) };
  }
  return { status: response.status, ok: response.ok, data };
}

const health = await fetchJson("/api/health");
if (!health.ok || health.data.ready !== true) {
  console.error("Health check failed:", health);
  process.exit(1);
}
console.log(
  `Health OK: ${health.data.service} ${health.data.version} commit=${
    health.data.commit ?? "unknown"
  }`,
);

if (withChat) {
  const chat = await fetchJson("/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", origin: baseUrl },
    body: JSON.stringify({
      messages: [{ role: "user", content: "Réponds uniquement: SMOKE_OK" }],
    }),
  });
  if (!chat.ok || typeof chat.data.reply !== "string" || !chat.data.reply.trim()) {
    console.error("Chat check failed:", chat);
    process.exit(1);
  }
  console.log(`Chat OK: ${chat.data.reply.slice(0, 80)}`);
}
