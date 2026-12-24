import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/chat/route.js";
import { LIMITS } from "../lib/config.js";
import {
  BUSINESS_CHAT_MODES,
  buildModeQuoteHref,
  CHAT_MODES,
  DEFAULT_CHAT_MODE,
  formatForwardedChatMessage,
  getChatModeDirective,
  getOfferForChatMode,
  getRecommendedCurrencyForLocale,
  isValidChatMode,
  normalizeChatMode,
  parseChatMode,
} from "../lib/chat-modes.js";
import { SUPPORTED_LOCALES } from "../lib/i18n/locales.js";
import { MESSAGES } from "../lib/i18n/messages.js";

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

function withEnv(values, fn) {
  const previous = {};
  for (const [key, value] of Object.entries(values)) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    });
}

test("chat mode helpers expose general + 3 business modes and validate strictly", () => {
  assert.equal(DEFAULT_CHAT_MODE, "general");
  assert.deepEqual([...CHAT_MODES], [
    "general",
    "ecommerce",
    "b2b_quote",
    "support",
  ]);
  assert.deepEqual([...BUSINESS_CHAT_MODES], [
    "ecommerce",
    "b2b_quote",
    "support",
  ]);

  assert.equal(isValidChatMode("ecommerce"), true);
  assert.equal(isValidChatMode("  B2B_QUOTE "), true);
  assert.equal(isValidChatMode("unknown"), false);
  assert.equal(isValidChatMode(null), false);

  assert.equal(normalizeChatMode("support"), "support");
  assert.equal(normalizeChatMode("invalid"), "general");

  assert.deepEqual(parseChatMode(undefined), { ok: true, mode: "general" });
  assert.deepEqual(parseChatMode(""), { ok: true, mode: "general" });
  assert.deepEqual(parseChatMode("ecommerce"), { ok: true, mode: "ecommerce" });
  assert.deepEqual(parseChatMode("invalid_mode"), { ok: false, mode: null });
  assert.deepEqual(parseChatMode(42), { ok: false, mode: null });
});

test("formatForwardedChatMessage keeps general mode unchanged and bounds business modes to 1100 chars", () => {
  const baseMessages = [{ role: "user", content: "Bonjour" }];
  assert.equal(
    formatForwardedChatMessage(baseMessages, { mode: "general" }),
    "Utilisateur: Bonjour",
  );
  assert.equal(getChatModeDirective("general", "fr"), "");

  for (const mode of BUSINESS_CHAT_MODES) {
    const longMessages = [
      { role: "user", content: "😀".repeat(600) + " Demande client urgente" },
      { role: "assistant", content: "Réponse ".repeat(200) },
      { role: "user", content: "Besoin d'un devis en EUR, USD et DZD ".repeat(40) },
    ];
    const formatted = formatForwardedChatMessage(longMessages, {
      mode,
      locale: "dz",
      historyWindow: LIMITS.historyWindow,
      maxForwardLength: LIMITS.maxForwardLength,
    });
    assert.ok(
      formatted.length <= LIMITS.maxForwardLength,
      `${mode} exceeded ${LIMITS.maxForwardLength}: ${formatted.length}`,
    );
    assert.match(formatted, /^\[Mode BOALEM /);
    assert.match(formatted, /الدارجة الجزائرية/);
    assert.doesNotMatch(formatted, /دابا|زوين|مزيان|كيداير/);
  }
});

test("all four locales define 3 one-click quick prompts for every chat mode with authentic Algerian Darija", () => {
  for (const locale of SUPPORTED_LOCALES) {
    const copy = MESSAGES[locale].chatModes;
    assert.ok(copy.label.trim().length > 0);
    assert.ok(copy.quickPromptsLabel.trim().length > 0);
    for (const mode of CHAT_MODES) {
      const item = copy.items[mode];
      assert.ok(item.label.trim().length > 0, `${locale}.${mode}.label`);
      assert.ok(item.badge.trim().length > 0, `${locale}.${mode}.badge`);
      assert.ok(item.description.trim().length > 0, `${locale}.${mode}.description`);
      assert.ok(item.placeholder.trim().length > 0, `${locale}.${mode}.placeholder`);
      assert.equal(item.prompts.length, 3, `${locale}.${mode} should have 3 prompts`);
      for (const prompt of item.prompts) {
        assert.ok(typeof prompt === "string" && prompt.trim().length >= 10);
      }
    }
  }

  const dzText = JSON.stringify(MESSAGES.dz.chatModes);
  for (const forbidden of ["دابا", "زوين", "مزيان", "كيداير"]) {
    assert.doesNotMatch(dzText, new RegExp(forbidden));
  }
});

test("POST /api/chat rejects unknown business modes with 400 INVALID_CHAT_MODE without calling upstream", async () => {
  let called = false;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    called = true;
    return Response.json({ reply: "should not happen" });
  };
  try {
    await withEnv(
      {
        CLOUDFLARE_WORKER_URL: "https://worker.example",
        BILLING_ENFORCEMENT: "false",
      },
      async () => {
        const res = await POST(
          makeChatRequest({
            messages: [{ role: "user", content: "Bonjour" }],
            mode: "nonexistent_mode",
          }),
        );
        assert.equal(res.status, 400);
        const data = await res.json();
        assert.equal(data.code, "INVALID_CHAT_MODE");
        assert.equal(called, false);
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("POST /api/chat forwards each business mode directive bounded to 1100 chars and returns mode", async () => {
  const seen = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    seen.push(JSON.parse(options.body));
    return Response.json({ reply: "Réponse BOALEM AI" });
  };
  try {
    await withEnv(
      {
        CLOUDFLARE_WORKER_URL: "https://worker.example",
        BILLING_ENFORCEMENT: "false",
      },
      async () => {
        for (const mode of CHAT_MODES) {
          const res = await POST(
            makeChatRequest({
              messages: [{ role: "user", content: "Besoin d'aide pro" }],
              mode,
              locale: "fr",
            }),
          );
          assert.equal(res.status, 200);
          const data = await res.json();
          assert.equal(data.reply, "Réponse BOALEM AI");
          assert.equal(data.mode, mode);
        }
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.equal(seen.length, 4);
  assert.deepEqual(seen[0], { message: "Utilisateur: Besoin d'aide pro" });
  assert.equal(seen[1].mode, "ecommerce");
  assert.match(seen[1].message, /\[Mode BOALEM E-commerce FR\/Darija DZ\]/);
  assert.ok(seen[1].message.length <= LIMITS.maxForwardLength);

  assert.equal(seen[2].mode, "b2b_quote");
  assert.match(seen[2].message, /\[Mode BOALEM Devis & B2B\]/);
  assert.ok(seen[2].message.length <= LIMITS.maxForwardLength);

  assert.equal(seen[3].mode, "support");
  assert.match(seen[3].message, /\[Mode BOALEM Support Client\]/);
  assert.ok(seen[3].message.length <= LIMITS.maxForwardLength);
});

test("buildModeQuoteHref maps business modes to /services pre-filled quote URLs across locales", () => {
  assert.equal(buildModeQuoteHref("general", "fr"), "");
  assert.equal(getOfferForChatMode("ecommerce"), "automation");
  assert.equal(getOfferForChatMode("b2b_quote"), "diagnostic");
  assert.equal(getOfferForChatMode("support"), "maintenance");
  assert.equal(getRecommendedCurrencyForLocale("dz"), "dzd");
  assert.equal(getRecommendedCurrencyForLocale("en"), "usd");
  assert.equal(getRecommendedCurrencyForLocale("fr"), "eur");
  assert.equal(getRecommendedCurrencyForLocale("ar"), "eur");

  assert.equal(
    buildModeQuoteHref("ecommerce", "dz"),
    "/services?offer=automation&currency=dzd&mode=ecommerce#devis",
  );
  assert.equal(
    buildModeQuoteHref("b2b_quote", "en"),
    "/services?offer=diagnostic&currency=usd&mode=b2b_quote#devis",
  );
  assert.equal(
    buildModeQuoteHref("support", "fr"),
    "/services?offer=maintenance&currency=eur&mode=support#devis",
  );

  for (const locale of SUPPORTED_LOCALES) {
    assert.ok(MESSAGES[locale].chatModes.quoteCtaLabel.trim().length > 0);
    assert.ok(MESSAGES[locale].chatModes.quoteCtaHint.trim().length > 0);
  }
});
