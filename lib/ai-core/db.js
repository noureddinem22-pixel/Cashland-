import pg from "pg";

const { Pool } = pg;
let poolInstance;

export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL_NOT_CONFIGURED");
  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
      ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: true }
    });
    poolInstance.on("error", () => {});
  }
  return poolInstance;
}

export function isAuthorizedInternalRequest(request) {
  const expected = process.env.AI_CORE_INTERNAL_TOKEN;
  const header = request.headers.get("authorization") || "";
  const supplied = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && requireTimingSafeEqual(a, b);
}

import { timingSafeEqual as requireTimingSafeEqual } from "node:crypto";

export function validTenantId(value) {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
