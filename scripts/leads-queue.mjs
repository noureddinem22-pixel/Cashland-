#!/usr/bin/env node
import { parseArgs } from "node:util";
import { getLeadsDatabaseConfig, listServiceLeads } from "../lib/leads-store.js";
import {
  buildLeadQueue,
  formatLeadQueue,
  OPEN_LEAD_STATUSES,
} from "../lib/leads/queue.js";

const { values } = parseArgs({
  options: {
    status: { type: "string", default: "" },
    limit: { type: "string", default: "200" },
    json: { type: "boolean", default: false },
  },
});

const config = getLeadsDatabaseConfig();
if (!config.configured) {
  console.error(
    "Aucune base configurée : posez DATABASE_URL (ou POSTGRES_URL) pour lire les leads.",
  );
  process.exit(1);
}

const statuses = values.status
  ? [values.status.trim().toLowerCase()]
  : [...OPEN_LEAD_STATUSES];
const limit = Number(values.limit);

try {
  const batches = await Promise.all(
    statuses.map((status) => listServiceLeads({ limit, status })),
  );
  const queue = buildLeadQueue(batches.flat());

  if (values.json) {
    console.log(JSON.stringify(queue, null, 2));
  } else {
    console.log(formatLeadQueue(queue));
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "LEADS_QUEUE_FAILED");
  process.exit(1);
}
