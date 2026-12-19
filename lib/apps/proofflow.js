import { AppInputError, asEnum, asList, normalizeText } from "./validation.js";

const DELIVERABLES = ["service", "invoice", "product", "partnership"];

const REQUIRED = {
  service: ["quote", "contract", "delivery_note", "invoice"],
  invoice: ["invoice", "payment_proof"],
  product: ["supplier_rights", "stock_check", "delivery_proof"],
  partnership: ["signed_agreement", "contact_proof", "scope"],
};

function normalizeProof(value) {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function reviewProof(input = {}) {
  const deliverable = asEnum(input.deliverable, DELIVERABLES, {
    name: "deliverable",
  });
  const raw = asList(input.proofs, { name: "proofs", min: 0, max: 100 });
  const proofs = [
    ...new Set(
      raw.map((proof) => {
        if (typeof proof !== "string") {
          throw new AppInputError(
            "Le champ « proofs » doit contenir uniquement du texte.",
          );
        }
        return normalizeProof(proof);
      }),
    ),
  ].filter(Boolean);
  const required = REQUIRED[deliverable];
  const present = required.filter((proof) => proofs.includes(proof));
  const missing = required.filter((proof) => !proofs.includes(proof));
  const extra = proofs.filter((proof) => !required.includes(proof));
  const complete = missing.length === 0;

  return {
    deliverable,
    required,
    present,
    missing,
    extra,
    complete,
    gate: complete ? "pass" : "blocked",
    nextAction: complete
      ? "Archiver les preuves et valider la livraison."
      : `Fournir : ${missing.join(", ")}.`,
  };
}
