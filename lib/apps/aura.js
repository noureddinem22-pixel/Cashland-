import { AppInputError, asEnum, asList, asNumber, asString } from "./validation.js";

const TRIGGERS = ["form_submit", "order_paid", "lead_created", "schedule"];
const STEP_TYPES = ["http", "email", "delay", "condition", "log"];
const METHODS = ["GET", "POST"];

function normalizeStep(step, index) {
  const prefix = `steps[${index}]`;
  if (!step || typeof step !== "object" || Array.isArray(step)) {
    throw new AppInputError(`L'étape ${index + 1} doit être un objet.`);
  }
  const type = asEnum(step.type, STEP_TYPES, { name: `${prefix}.type` });
  if (type === "http") {
    const url = asString(step.url, { name: `${prefix}.url`, max: 2000 });
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      throw new AppInputError(`L'étape ${index + 1} doit contenir une URL valide.`);
    }
    if (parsed.protocol !== "https:") {
      throw new AppInputError(`L'étape ${index + 1} doit utiliser une URL https.`);
    }
    if (parsed.username || parsed.password) {
      throw new AppInputError(
        `L'étape ${index + 1} ne doit pas contenir d'identifiants dans l'URL.`,
      );
    }
    return {
      type,
      url,
      method: asEnum(step.method, METHODS, {
        name: `${prefix}.method`,
        fallback: "POST",
      }),
    };
  }
  if (type === "email") {
    const to = asString(step.to, { name: `${prefix}.to`, max: 200 });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) {
      throw new AppInputError(`L'étape ${index + 1} doit contenir une adresse e-mail valide.`);
    }
    return {
      type,
      to,
      subject: asString(step.subject, {
        name: `${prefix}.subject`,
        max: 200,
        required: false,
        fallback: "Notification AURA",
      }),
    };
  }
  if (type === "delay") {
    return {
      type,
      minutes: asNumber(step.minutes, {
        name: `${prefix}.minutes`,
        min: 1,
        max: 1440,
        integer: true,
      }),
    };
  }
  if (type === "condition") {
    return {
      type,
      field: asString(step.field, { name: `${prefix}.field`, max: 80 }),
      equals: asString(step.equals, { name: `${prefix}.equals`, max: 200 }),
    };
  }
  return {
    type,
    message: asString(step.message, { name: `${prefix}.message`, max: 500 }),
  };
}

export function planAutomation(input = {}) {
  const name = asString(input.name, { name: "name", max: 120 });
  const trigger = asEnum(input.trigger, TRIGGERS, { name: "trigger" });
  const rawSteps = asList(input.steps, { name: "steps", min: 1, max: 20 });
  const steps = rawSteps.map(normalizeStep);
  const requiresApproval = steps.some(
    (step) => step.type === "http" || step.type === "email",
  );
  const estimatedSeconds = steps.reduce(
    (total, step) => total + (step.type === "delay" ? step.minutes * 60 : 2),
    0,
  );
  const counts = STEP_TYPES.reduce((acc, type) => {
    acc[type] = steps.filter((step) => step.type === type).length;
    return acc;
  }, {});

  return {
    name,
    trigger,
    steps,
    stepCount: steps.length,
    counts,
    requiresApproval,
    estimatedSeconds,
    externalEffects: steps.filter((step) => step.type === "http" || step.type === "email").length,
  };
}

export function simulateAutomation(input = {}) {
  const plan = planAutomation(input);
  const startAt = asString(input.startAt, {
    name: "startAt",
    max: 40,
    required: false,
    fallback: "1970-01-01T00:00:00.000Z",
  });
  const start = new Date(startAt);
  if (Number.isNaN(start.getTime())) {
    throw new AppInputError("La date de départ est invalide.");
  }
  let offsetSeconds = 0;
  const log = plan.steps.map((step, index) => {
    offsetSeconds += step.type === "delay" ? step.minutes * 60 : 2;
    const status =
      step.type === "http" || step.type === "email"
        ? "queued"
        : step.type === "condition"
          ? "evaluated"
          : "done";
    return {
      index: index + 1,
      type: step.type,
      status,
      atSeconds: offsetSeconds,
      at: new Date(start.getTime() + offsetSeconds * 1000).toISOString(),
    };
  });

  return {
    dryRun: true,
    executed: false,
    name: plan.name,
    trigger: plan.trigger,
    requiresApproval: plan.requiresApproval,
    externalEffects: plan.externalEffects,
    stepCount: plan.stepCount,
    totalSeconds: offsetSeconds,
    log,
  };
}

// --- Live execution (server-side only, never exposed by /api/apps) ---
// The public handler stays simulateAutomation (dryRun: true). Live mode is
// opt-in per call, requires explicit approval when a step has external
// effects, an exact host allowlist for HTTP, and injected senders so tests
// and callers control every side effect. Nothing here runs by default.

const BLOCKED_HOSTS = new Set(["169.254.169.254", "metadata.google.internal"]);

export function evaluateCondition(step, context = {}) {
  const raw = context?.[step.field];
  if (raw === undefined || raw === null) return false;
  const expected = String(step.equals).trim();
  const match = expected.match(/^(>=|<=|>|<|!=|=)?\s*(.+)$/);
  const operator = match[1] || "=";
  const operand = match[2].trim();
  // Only real numbers and non-empty numeric strings compare numerically:
  // Number("") and Number(true) would otherwise coerce to 0 and 1 and let
  // a blank or boolean field satisfy a numeric condition.
  const numericRaw =
    typeof raw === "number" ||
    (typeof raw === "string" && raw.trim() !== "" && Number.isFinite(Number(raw)));
  const leftNumber = Number(raw);
  const rightNumber = Number(operand);
  if (numericRaw && Number.isFinite(leftNumber) && Number.isFinite(rightNumber)) {
    if (operator === ">=") return leftNumber >= rightNumber;
    if (operator === "<=") return leftNumber <= rightNumber;
    if (operator === ">") return leftNumber > rightNumber;
    if (operator === "<") return leftNumber < rightNumber;
    if (operator === "!=") return leftNumber !== rightNumber;
    return leftNumber === rightNumber;
  }
  const left = String(raw);
  if (operator === "!=") return left !== operand;
  if (operator === "=") return left === operand;
  return false;
}

export async function executeAutomation(input = {}, options = {}) {
  if (options.mode !== "live") {
    throw new AppInputError(
      "L'exécution réelle exige mode: \"live\" explicite ; par défaut AURA simule.",
      "AURA_LIVE_NOT_ENABLED",
      403,
    );
  }
  const plan = planAutomation(input);
  if (plan.requiresApproval && options.approved !== true) {
    throw new AppInputError(
      "Cette automatisation a des effets externes et exige une approbation explicite.",
      "AURA_APPROVAL_REQUIRED",
      403,
    );
  }
  const allowedHosts = new Set(
    (options.allowedHosts || []).map((host) => String(host).toLowerCase()),
  );
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const sendEmail = options.sendEmail;
  const sleep =
    options.sleep || ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const maxDelaySeconds = options.maxDelaySeconds ?? 300;
  const timeoutMs = options.timeoutMs ?? 10000;
  const context = options.context || {};
  const log = [];
  let halted = false;

  for (const [index, step] of plan.steps.entries()) {
    const entry = { index: index + 1, type: step.type };
    if (halted) {
      log.push({ ...entry, status: "skipped" });
      continue;
    }
    try {
      if (step.type === "log") {
        log.push({ ...entry, status: "done", message: step.message });
      } else if (step.type === "condition") {
        const passed = evaluateCondition(step, context);
        log.push({ ...entry, status: passed ? "passed" : "not_met" });
        if (!passed) halted = true;
      } else if (step.type === "delay") {
        const seconds = step.minutes * 60;
        if (seconds > maxDelaySeconds) {
          log.push({ ...entry, status: "blocked", reason: "DELAY_ABOVE_LIVE_CAP" });
          halted = true;
        } else {
          await sleep(seconds * 1000);
          log.push({ ...entry, status: "done", seconds });
        }
      } else if (step.type === "http") {
        const host = new URL(step.url).hostname.toLowerCase();
        if (BLOCKED_HOSTS.has(host) || !allowedHosts.has(host)) {
          log.push({ ...entry, status: "blocked", reason: "HOST_NOT_ALLOWLISTED" });
          halted = true;
        } else {
          const response = await fetchImpl(step.url, {
            method: step.method,
            redirect: "manual",
            signal: AbortSignal.timeout(timeoutMs),
            headers: { "content-type": "application/json" },
            body:
              step.method === "POST"
                ? JSON.stringify({ automation: plan.name, trigger: plan.trigger })
                : undefined,
          });
          const ok = response.status >= 200 && response.status < 300;
          log.push({
            ...entry,
            status: ok ? "done" : "failed",
            httpStatus: response.status,
          });
          if (!ok) halted = true;
        }
      } else if (step.type === "email") {
        if (typeof sendEmail !== "function") {
          log.push({ ...entry, status: "blocked", reason: "EMAIL_SENDER_NOT_CONFIGURED" });
          halted = true;
        } else {
          await sendEmail({ to: step.to, subject: step.subject, automation: plan.name });
          log.push({ ...entry, status: "done" });
        }
      }
    } catch (error) {
      log.push({
        ...entry,
        status: "failed",
        reason: error?.name === "TimeoutError" ? "TIMEOUT" : "STEP_FAILED",
      });
      halted = true;
    }
  }

  return {
    dryRun: false,
    executed: true,
    completed: !halted,
    name: plan.name,
    trigger: plan.trigger,
    requiresApproval: plan.requiresApproval,
    externalEffects: plan.externalEffects,
    stepCount: plan.stepCount,
    log,
  };
}
