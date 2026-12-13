#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MAX_FILE_BYTES = 1024 * 1024;
const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  ".next",
  "out",
  "build",
  "coverage",
  ".vercel",
  ".agent-sandbox",
  "playwright-report",
  "test-results",
]);
const SKIP_FILES = new Set(["package-lock.json"]);
const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".pdf",
  ".zip",
  ".gz",
  ".woff",
  ".woff2",
  ".ttf",
  ".mp4",
]);
const IGNORE_LINE =
  /(secret-scan:allow|example|placeholder|dummy|fake|redacted|your[_-]|xxx)/i;

const PATTERNS = [
  { name: "stripe-live-key", regex: /\bsk_live_[A-Za-z0-9]{16,}\b/ },
  { name: "stripe-test-key", regex: /\bsk_test_[A-Za-z0-9]{20,}\b/ },
  { name: "stripe-webhook-secret", regex: /\bwhsec_[A-Za-z0-9]{16,}\b/ },
  { name: "github-pat", regex: /\bghp_[A-Za-z0-9]{30,}\b/ },
  { name: "github-fine-grained-pat", regex: /\bgithub_pat_[A-Za-z0-9_]{30,}\b/ },
  { name: "aws-access-key", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "slack-token", regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: "google-api-key", regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: "openai-key", regex: /\bsk-[A-Za-z0-9]{20,}\b/ },
  {
    name: "private-key",
    regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  },
  {
    name: "database-url",
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?):\/\/[^\s:@/]+:[^\s@/]+@/,
  },
];

const findings = [];

async function scanFile(absolute) {
  const stat = await fs.stat(absolute);
  if (!stat.isFile() || stat.size > MAX_FILE_BYTES) return;
  if (SKIP_FILES.has(path.basename(absolute))) return;
  if (BINARY_EXTENSIONS.has(path.extname(absolute).toLowerCase())) return;

  const content = await fs.readFile(absolute, "utf8");
  if (content.includes("\u0000")) return;

  const lines = content.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (IGNORE_LINE.test(line)) continue;
    for (const pattern of PATTERNS) {
      if (pattern.regex.test(line)) {
        findings.push({
          file: path.relative(ROOT, absolute),
          line: index + 1,
          pattern: pattern.name,
        });
      }
    }
  }
}

async function walk(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) await walk(path.join(directory, entry.name));
      continue;
    }
    if (entry.isFile()) await scanFile(path.join(directory, entry.name));
  }
}

await walk(ROOT);

if (findings.length > 0) {
  for (const finding of findings) {
    console.error(`[${finding.pattern}] ${finding.file}:${finding.line}`);
  }
  console.error(`Secret scan: ${findings.length} potential secret(s) found.`);
  process.exit(1);
}

console.log("Secret scan: no hardcoded credentials found.");
