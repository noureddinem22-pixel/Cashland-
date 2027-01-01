import js from "@eslint/js";
import next from "@next/eslint-plugin-next";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/out/**",
      "**/build/**",
      "**/coverage/**",
      "**/.vercel/**",
      "**/.agent-sandbox/**",
      "**/playwright-report/**",
      "**/test-results/**",
      "**/next-env.d.ts",
    ],
  },
  js.configs.recommended,
  next.configs["core-web-vitals"],
  {
    files: ["**/*.{js,mjs,cjs}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    plugins: { react, "react-hooks": reactHooks },
    settings: { react: { version: "detect" } },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Two async loaders still fetch a same-origin API route in an effect and
      // setState once the response resolves (account-console, control-tower
      // supervision). React documents that pattern for data fetching; the rule
      // flags it because it traces into the async helper and sees a setState
      // reachable from the effect, even though it runs after an await, so there
      // is no synchronous cascade to remove. The hydration-sensitive reads that
      // used to be here now use useSyncExternalStore with getServerSnapshot.
      // Kept as a warning so new instances stay visible without blocking CI.
      "react-hooks/set-state-in-effect": "warn",
      "react/jsx-uses-vars": "error",
      "react/jsx-uses-react": "off",
      "no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-console": "off",
    },
  },
];
