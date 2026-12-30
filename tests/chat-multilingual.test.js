import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/chat/route.js";
import { getLanguageDirective, getChatModeDirective, formatForwardedChatMessage } from "../lib/chat-modes.js";
import { isChatMultilingual, LIMITS } from "../lib/config.js";

const ORIGIN = "https://dahka.example";

function makeChatRequest(body) {
  return new Request(`${ORIGIN}/api/chat`, {
    method: "POST",
    headers: {
      origin: ORIGIN,
      host: "dahka.example",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

async function withEnv(values, fn) {
  const previous = {};
  for (const [key, value] of Object.entries(values)) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return await fn();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("multilingual replies are off unless the owner opts in", () => {
  assert.equal(isChatMultilingual({}), false);
  assert.equal(isChatMultilingual({ CHAT_MULTILINGUAL_REPLIES: "" }), false);
  assert.equal(isChatMultilingual({ CHAT_MULTILINGUAL_REPLIES: "false" }), false);
  assert.equal(isChatMultilingual({ CHAT_MULTILINGUAL_REPLIES: "true" }), true);
  assert.equal(isChatMultilingual({ CHAT_MULTILINGUAL_REPLIES: " TRUE " }), true);
  assert.equal(isChatMultilingual({ CHAT_MULTILINGUAL_REPLIES: "1" }), true);
});

test("no directive is added while the flag is off", () => {
  assert.equal(getLanguageDirective("en"), "");
  assert.equal(getLanguageDirective("en", { multilingual: false }), "");
  assert.equal(getChatModeDirective("general", "en"), "");
  assert.equal(
    formatForwardedChatMessage([{ role: "user", content: "Hello" }], { locale: "en" }),
    "Utilisateur: Hello",
  );
});

test("the flag adds a language directive for every UI locale", () => {
  assert.match(getLanguageDirective("en", { multilingual: true }), /langue du dernier message.*à défaut, en anglais/);
  assert.match(getLanguageDirective("ar", { multilingual: true }), /à défaut, en arabe standard/);
  assert.match(getLanguageDirective("dz", { multilingual: true }), /darija algérienne \(jamais marocaine\)/);
  // Content locales are valid reply targets too: /es and /pt pages exist.
  assert.match(getLanguageDirective("es", { multilingual: true }), /à défaut, en espagnol/);
  assert.match(getLanguageDirective("pt", { multilingual: true }), /à défaut, en portugais/);
  // Darija stays available from every other language: it is the product.
  for (const locale of ["fr", "en", "es", "pt", "ar"]) {
    assert.match(getLanguageDirective(locale, { multilingual: true }), /darija algérienne/);
  }
  assert.equal(getLanguageDirective("de", { multilingual: true }), "");
});

test("the language directive replaces the French-only locale hint in business modes", () => {
  const english = getChatModeDirective("support", "en", { multilingual: true });
  assert.match(english, /^\[Mode BOALEM Support Client\]/);
  assert.doesNotMatch(english, /réponses en français ou darija/);
  assert.match(getChatModeDirective("support", "en"), /réponses en français ou darija/);
});

test("the forwarded message stays within the size budget when multilingual", () => {
  const formatted = formatForwardedChatMessage(
    [{ role: "user", content: "Please summarise this contract".repeat(80) }],
    { mode: "support", locale: "en", multilingual: true, historyWindow: 8, maxForwardLength: LIMITS.maxForwardLength },
  );
  assert.ok(formatted.length <= LIMITS.maxForwardLength);
  assert.match(formatted, /\[Langue de réponse\]/);
});

test("POST /api/chat forwards the language directive only when enabled", async () => {
  const bodies = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    bodies.push(JSON.parse(init.body));
    return Response.json({ reply: "ok" });
  };
  try {
    await withEnv({ CHAT_MULTILINGUAL_REPLIES: undefined }, async () => {
      const response = await POST(makeChatRequest({ messages: [{ role: "user", content: "Hello there" }], locale: "en" }));
      assert.equal(response.status, 200);
    });
    await withEnv({ CHAT_MULTILINGUAL_REPLIES: "true" }, async () => {
      const response = await POST(makeChatRequest({ messages: [{ role: "user", content: "Hello there" }], locale: "en" }));
      assert.equal(response.status, 200);
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(bodies.length, 2);
  assert.doesNotMatch(bodies[0].message, /Langue de réponse/);
  assert.match(bodies[1].message, /à défaut, en anglais/);
  assert.match(bodies[1].message, /Hello there/);
});

test("a translated page forwards its own language even with a French interface cookie", async () => {
  const bodies = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    bodies.push(JSON.parse(init.body));
    return Response.json({ reply: "ok" });
  };
  try {
    await withEnv({ CHAT_MULTILINGUAL_REPLIES: "true" }, async () => {
      const request = new Request(`${ORIGIN}/api/chat`, {
        method: "POST",
        headers: {
          origin: ORIGIN,
          host: "dahka.example",
          "content-type": "application/json",
          "x-dahka-path-locale": "es",
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: "¿Cómo sigo mi pedido?" }],
          locale: "fr",
        }),
      });
      const response = await POST(request);
      assert.equal(response.status, 200);
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(bodies.length, 1);
  assert.match(bodies[0].message, /à défaut, en espagnol/);
});
