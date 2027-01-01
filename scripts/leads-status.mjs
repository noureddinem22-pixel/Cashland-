#!/usr/bin/env node
import { parseArgs } from "node:util";
import {
  getLeadsDatabaseConfig,
  normalizeLeadStatusUpdate,
  updateServiceLeadStatus,
} from "../lib/leads-store.js";

const { values } = parseArgs({
  options: {
    reference: { type: "string" },
    status: { type: "string" },
  },
});

const check = normalizeLeadStatusUpdate({
  reference: values.reference,
  status: values.status,
});
if (!check.ok) {
  console.error(
    check.error === "reference"
      ? "Référence invalide. Format attendu : DHK-AAAAMMJJ-XXXXXX."
      : "Statut invalide : new, contacted, qualified, won ou archived.",
  );
  process.exit(1);
}

if (!getLeadsDatabaseConfig().configured) {
  console.error(
    "Aucune base configurée : posez DATABASE_URL (ou POSTGRES_URL) pour modifier un lead.",
  );
  process.exit(1);
}

try {
  const lead = await updateServiceLeadStatus(check.update);
  if (!lead) {
    console.error(`Aucun lead avec la référence ${check.update.reference}.`);
    process.exit(1);
  }
  console.log(`${lead.reference} -> ${lead.status} (${lead.updated_at || "maintenant"})`);
  if (lead.status === "won") {
    console.log(
      `Encaissement : npm run license:issue -- --invoice --amount <unité mineure> --currency ${lead.currency || "eur"} --email ${lead.email} --lead ${lead.reference}`,
    );
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "LEAD_STATUS_FAILED");
  process.exit(1);
}
