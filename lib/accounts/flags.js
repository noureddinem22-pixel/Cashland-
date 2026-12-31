import { isDatabaseConfigured } from "../db/connection.js";

export function isAccountsEnabled(env = process.env) {
  return env.ACCOUNTS_ENABLED === "true" && isDatabaseConfigured(env);
}
