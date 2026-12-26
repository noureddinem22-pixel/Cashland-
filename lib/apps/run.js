import { getApp } from "./registry.js";
import { AppInputError } from "./validation.js";
import { summarizeCatalog } from "./clic-dino.js";
import { qualifyLead } from "./nexus-business.js";
import { diagnose } from "./nexus-repair.js";
import { buildAssistantBrief } from "./boalem.js";
import { prepareConversation } from "./dzirigpt.js";
import { simulateAutomation } from "./aura.js";
import { controlTower } from "./dahka-os.js";
import { search } from "./dreaming.js";
import { computeLedger } from "./fin-log.js";
import { evaluateIdeas } from "./innovatepro.js";
import { reviewProof } from "./proofflow.js";
import { planProject } from "./projectflow.js";

const HANDLERS = Object.freeze({
  "clic-dino": summarizeCatalog,
  "nexus-business-ai": qualifyLead,
  "nexus-repair-ai": diagnose,
  "boalem-ai": buildAssistantBrief,
  "dzirigpt-infinity": prepareConversation,
  "aura-automation-hub": simulateAutomation,
  "dahka-os": controlTower,
  dreaming: search,
  "dahka-fin-log": computeLedger,
  innovatepro: evaluateIdeas,
  proofflow: reviewProof,
  projectflow: planProject,
});

export function runApp(slug, input = {}) {
  const app = getApp(slug);
  if (!app) {
    throw new AppInputError("Application inconnue.", "UNKNOWN_APP", 404);
  }
  const handler = HANDLERS[slug];
  if (!handler) {
    throw new AppInputError(
      "Cette application n'a pas encore de moteur.",
      "APP_NOT_IMPLEMENTED",
      501,
    );
  }
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new AppInputError("Les données d'entrée doivent être un objet.");
  }
  return { app: slug, action: app.action, result: handler(input) };
}
