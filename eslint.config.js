import tseslint from "typescript-eslint";
export default [
  {
    ignores: [
      ".tools/**",
      "artifacts/**",
      "node_modules/**",
      "dist/**",
      "**/generated/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,js,mjs}"],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
    },
  },
];
