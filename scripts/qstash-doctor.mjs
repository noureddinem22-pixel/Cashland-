#!/usr/bin/env node
// Reports whether QStash is ready to sign deliveries to the dunning route.
// Prints booleans and codes only: a signing key must never reach a log.

import { getQstashConfig } from "../lib/qstash/signature.js";

const config = getQstashConfig(process.env);
const checks = [
  ["QSTASH_CURRENT_SIGNING_KEY", Boolean(config.current)],
  ["QSTASH_NEXT_SIGNING_KEY", Boolean(config.next)],
  ["QSTASH_DESTINATION_URL", Boolean(config.destination)],
  [
    "CRON_SECRET (repli bearer, 16+)",
    (process.env.CRON_SECRET || "").trim().length >= 16,
  ],
];

for (const [name, ok] of checks) {
  console.log(`${ok ? "OK  " : "--  "} ${name}: ${ok ? "défini" : "absent"}`);
}

const ready = config.configured;
console.log(
  ready
    ? "\nQSTASH_READY: /api/cron/dunning accepte une livraison signée."
    : "\nQSTASH_NOT_CONFIGURED: la route reste sur le chemin CRON_SECRET.",
);
process.exit(0);
