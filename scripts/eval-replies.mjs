#!/usr/bin/env node
// Measures the language the chat actually answers in, through the same message
// contract the app forwards. Run before claiming a language in copy, and after
// any Worker or prompt change.
//
//   npm run eval:replies -- --base https://dahka-chatbot-ai-live.noureddinem22.workers.dev
//   npm run eval:replies -- --control --json
import { formatForwardedChatMessage } from "../lib/chat-modes.js";
import { getWorkerConfig } from "../lib/config.js";
import { REPLY_CASES } from "../lib/ai/eval/reply-cases.js";
import { identifyReplyLanguage } from "../lib/ai/eval/reply-language.js";

function parseArgs(argv) {
  const args = {
    base: process.env.DAHKA_EVAL_WORKER_URL || getWorkerConfig().url,
    min: 0.8,
    delay: 1500,
    json: false,
    control: false,
    target: "worker",
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--base") args.base = argv[++index];
    else if (arg.startsWith("--base=")) args.base = arg.slice("--base=".length);
    else if (arg === "--min") args.min = Number(argv[++index]);
    else if (arg === "--delay") args.delay = Number(argv[++index]);
    else if (arg === "--target") args.target = argv[++index];
    else if (arg.startsWith("--target=")) args.target = arg.slice("--target=".length);
    else if (arg === "--control") args.control = true;
    else if (arg === "--json") args.json = true;
    else if (arg === "--help" || arg === "-h") args.help = true;
  }
  args.base = String(args.base || getWorkerConfig().url).replace(/\/+$/, "");
  args.target = args.target === "app" ? "app" : "worker";
  return args;
}

function excerpt(text, max = 90) {
  const clean = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length <= max ? clean : `${clean.slice(0, max)}…`;
}

// `worker` measures the model with a message the app would forward.
// `app` measures the deployed route end to end, directive included.
async function ask({ base, target, locale, prompt, multilingual }) {
  const message = formatForwardedChatMessage([{ role: "user", content: prompt }], {
    mode: "general",
    locale,
    multilingual,
  });
  const body =
    target === "app"
      ? { messages: [{ role: "user", content: prompt }], locale }
      : { message };
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: base },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (response.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      continue;
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return { ok: false, status: response.status, reply: "", message };
    return {
      ok: true,
      status: response.status,
      reply: String(data.reply || ""),
      message,
    };
  }
  return { ok: false, status: 429, reply: "", message };
}

function score(results) {
  const perLocale = new Map();
  for (const item of results) {
    const bucket = perLocale.get(item.expect) || {
      total: 0,
      correct: 0,
      seen: new Map(),
    };
    bucket.total += 1;
    bucket.seen.set(item.actual, (bucket.seen.get(item.actual) || 0) + 1);
    if (item.actual === item.expect) bucket.correct += 1;
    perLocale.set(item.expect, bucket);
  }
  const total = results.filter((item) => item.ok).length;
  const correct = results.filter((item) => item.ok && item.actual === item.expect).length;
  return {
    total,
    correct,
    accuracy: total === 0 ? 0 : correct / total,
    perLocale: Object.fromEntries(
      [...perLocale.entries()].map(([locale, bucket]) => [
        locale,
        { ...bucket, seen: Object.fromEntries(bucket.seen) },
      ]),
    ),
  };
}

async function runPass({ base, target, delay, multilingual, label }) {
  const results = [];
  for (const item of REPLY_CASES) {
    const answer = await ask({
      base,
      target,
      locale: item.locale,
      prompt: item.prompt,
      multilingual,
    });
    const actual = answer.ok ? identifyReplyLanguage(answer.reply).language : "error";
    results.push({ ...item, ...answer, actual });
    if (!args.json) {
      const verdict = answer.ok ? (actual === item.expect ? "ok  " : "LEAK") : "FAIL";
      console.log(
        `${verdict} ${label} ${item.id.padEnd(10)} locale=${item.locale} expect=${item.expect} got=${actual} :: ${excerpt(answer.reply)}`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  return results;
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log(
    "Usage: npm run eval:replies -- [--base URL] [--target worker|app] [--min 0.8] [--delay 1500] [--control] [--json]",
  );
  process.exit(0);
}

const primary = await runPass({
  base: args.base,
  target: args.target,
  delay: args.delay,
  multilingual: true,
  label: "multi",
});

const control = args.control
  ? await runPass({
      base: args.base,
      target: args.target,
      delay: args.delay,
      multilingual: false,
      label: "base ",
    })
  : [];

const report = {
  base: args.base,
  target: args.target,
  multilingual: score(primary),
  control: control.length ? score(control) : null,
  failures: primary
    .filter((item) => !item.ok || item.actual !== item.expect)
    .map(({ id, locale, expect, actual, status }) => ({
      id,
      locale,
      expect,
      actual,
      status,
    })),
};

if (args.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const { multilingual, control: base } = report;
  console.log(
    `\nMultilingual replies: ${multilingual.correct}/${multilingual.total} (${(multilingual.accuracy * 100).toFixed(1)}%)`,
  );
  for (const [locale, bucket] of Object.entries(multilingual.perLocale)) {
    console.log(
      `- ${locale}: ${bucket.correct}/${bucket.total} · answers seen: ${Object.entries(
        bucket.seen,
      )
        .map(([lang, count]) => `${lang} ${count}`)
        .join(", ")}`,
    );
  }
  if (base) {
    console.log(
      `Without the directive (control): ${base.correct}/${base.total} (${(base.accuracy * 100).toFixed(1)}%)`,
    );
  }
  if (report.failures.length) {
    console.log("Failures:");
    for (const failure of report.failures) {
      console.log(
        `- ${failure.id}: expected ${failure.expect}, got ${failure.actual}${failure.status && failure.status !== 200 ? ` (HTTP ${failure.status})` : ""}`,
      );
    }
  }
}

if (report.multilingual.total === 0) {
  console.error("FAIL: no reply could be measured");
  process.exitCode = 1;
} else if (report.multilingual.accuracy < args.min) {
  console.error(
    `FAIL: ${(report.multilingual.accuracy * 100).toFixed(1)}% is below the ${(args.min * 100).toFixed(0)}% threshold`,
  );
  process.exitCode = 1;
} else {
  console.log("PASS");
}
