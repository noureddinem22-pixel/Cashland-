#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  diagnoseManualKeyPair,
  readPublicKeyFromVercelConfig,
} from "../lib/billing/license-doctor.js";

const { values } = parseArgs({
  options: {
    "private-key": { type: "string" },
    "public-key": { type: "string" },
    "vercel-json": { type: "string", default: "vercel.json" },
    "site-url": { type: "string" },
  },
});

const privateKeyPath = resolve(
  values["private-key"] ||
    process.env.MANUAL_LICENSE_PRIVATE_KEY_FILE ||
    ".secrets/manual-license-private.key",
);

let privateKey = "";
try {
  privateKey = readFileSync(privateKeyPath, "utf8").trim();
} catch {
  console.error(`Private key not found: ${privateKeyPath}`);
  console.error("Run npm run license:keygen or pass --private-key <file>.");
  process.exit(1);
}

let publicKey = (
  values["public-key"] ||
  process.env.MANUAL_LICENSE_PUBLIC_KEY ||
  ""
).trim();
let source = values["public-key"] ? "argument" : "environment";
if (!publicKey) {
  try {
    const config = JSON.parse(readFileSync(resolve(values["vercel-json"]), "utf8"));
    publicKey = readPublicKeyFromVercelConfig(config);
    source = values["vercel-json"];
  } catch {
    // The diagnosis below reports the missing public key.
  }
}

const result = diagnoseManualKeyPair({ privateKey, publicKey });
console.log(`Private key: ${privateKeyPath} (not printed)`);
console.log(`Public key source: ${publicKey ? source : "missing"}`);

if (!result.ok) {
  console.error(`Pair: ${result.code}`);
  if (result.code === "PAIR_MISMATCH") {
    console.error("The private key does not match MANUAL_LICENSE_PUBLIC_KEY.");
    console.error(
      "Copy the matching public key into vercel.json, or rotate the pair with npm run license:keygen.",
    );
  }
  process.exit(1);
}

const site = (
  values["site-url"] ||
  process.env.BILLING_SITE_URL ||
  process.env.SITE_URL ||
  "https://dahka-chatbot-repaired.vercel.app"
).replace(/\/+$/, "");

console.log("Pair: MATCH");
console.log(`Activation page: ${site}/pricing#license`);
console.log(
  `Issue a key: npm run license:issue -- --private-key ${privateKeyPath} --plan pro --days 365`,
);
