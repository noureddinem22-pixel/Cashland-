export function isAccountsEnabled(env = process.env) {
  return env.ACCOUNTS_ENABLED === "true" && Boolean(env.DATABASE_URL);
}
