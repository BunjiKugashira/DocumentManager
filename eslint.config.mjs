import js from "@eslint/js";
import next from "@next/eslint-plugin-next";
import reactHooks from "eslint-plugin-react-hooks";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import tseslint from "typescript-eslint";

const config = [
  {
    ignores: [
      ".next/**",
      ".github/**/*.cjs",
      "commitlint.config.cjs",
      "next-env.d.ts",
      "prisma/apply-migration.mjs",
      "src/generated/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  next.configs.recommended,
  next.configs["core-web-vitals"],
  reactHooks.configs.flat.recommended,
  {
    plugins: { "simple-import-sort": simpleImportSort },
    rules: {
      "@typescript-eslint/member-ordering": ["error", {
        default: {
          memberTypes: [
            "signature", "public-field", "protected-field", "private-field", "#private-field",
            "field", "constructor", "public-method", "protected-method", "private-method",
            "#private-method", "method",
          ],
          order: "alphabetically",
        },
      }],
      "complexity": ["error", 10],
      "simple-import-sort/imports": "error",
    },
  },
];

export default config;
