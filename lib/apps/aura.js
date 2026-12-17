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
