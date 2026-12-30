// Plans the one-command online-checkout rollout. Pure: it only inspects the
// passed env and returns the exact setup command plus whether the provider token
// is present. It never calls the network or writes anything; scripts/
// billing-rollout.mjs executes the plan when the token exists.
export const ROLLOUT_PROVIDERS = Object.freeze(["stripe", "polar"]);

const TOKEN_KEY = Object.freeze({
  stripe: "STRIPE_SECRET_KEY",
  polar: "POLAR_ACCESS_TOKEN",
});

const SETUP_SCRIPT = Object.freeze({
  stripe: "stripe:setup",
  polar: "polar:setup",
});

export function planBillingRollout({
  env = process.env,
  provider,
  currencies = "all",
} = {}) {
  const resolved = ROLLOUT_PROVIDERS.includes(provider)
    ? provider
    : ROLLOUT_PROVIDERS.includes(env.BILLING_PROVIDER)
      ? env.BILLING_PROVIDER
      : "stripe";

  const tokenKey = TOKEN_KEY[resolved];
  const token = String(env[tokenKey] || "").trim();
  const setupArgs =
    resolved === "polar"
      ? ["--all", "--apply"]
      : [`--currencies=${currencies}`, "--apply"];

  return {
    provider: resolved,
    tokenKey,
    ready: token.length > 0,
    setupScript: SETUP_SCRIPT[resolved],
    setupArgs,
    setupCommand: `npm run ${SETUP_SCRIPT[resolved]} -- ${setupArgs.join(" ")}`,
    preflightCommand: "npm run billing:preflight -- --check-provider",
    envHint:
      resolved === "polar"
        ? "POLAR_PRODUCT_PRO_<INTERVAL>_<CUR> (from the setup output)"
        : "STRIPE_PRICE_PRO_<INTERVAL>_<CUR> (from the setup output)",
  };
}
