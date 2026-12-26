import { AppInputError, asEnum, asList, normalizeText } from "./validation.js";

const DELIVERABLES = ["service", "invoice", "product", "partnership"];

const REQUIRED = {
  service: ["quote", "contract", "delivery_note", "invoice"],
  invoice: ["invoice", "payment_proof"],
  product: ["supplier_rights", "stock_check", "delivery_proof"],
  partnership: ["signed_agreement", "contact_proof", "scope"],
};

// Alias français (et variantes) acceptés pour chaque preuve canonique :
// un marchand qui fournit « devis, contrat, bon de livraison, facture »
// ne doit pas être bloqué par la langue des libellés.
const ALIASES = {
  devis: "quote",
  contrat: "contract",
  bon_de_livraison: "delivery_note",
  bordereau_de_livraison: "delivery_note",
  facture: "invoice",
  preuve_de_paiement: "payment_proof",
  justificatif_de_paiement: "payment_proof",
  recu_de_paiement: "payment_proof",
  droits_fournisseur: "supplier_rights",
  autorisation_fournisseur: "supplier_rights",
  controle_stock: "stock_check",
  verification_stock: "stock_check",
  preuve_de_livraison: "delivery_proof",
  accord_signe: "signed_agreement",
  convention_signee: "signed_agreement",
  preuve_de_contact: "contact_proof",
  perimetre: "scope",
  cahier_des_charges: "scope",
};

const KNOWN = new Set(Object.values(REQUIRED).flat());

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
        const normalized = normalizeProof(proof);
          return ALIASES[normalized] || normalized;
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
    unknown: extra.filter((proof) => !KNOWN.has(proof)),
    completenessPercent: Math.round((present.length / required.length) * 100),
    complete,
    gate: complete ? "pass" : "blocked",
    nextAction: complete
      ? "Archiver les preuves et valider la livraison."
      : `Fournir : ${missing.join(", ")}.`,
  };
}
