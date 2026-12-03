import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Ficheiros gerados ou de ferramentas, que não são código da app:
    ".netlify/**",
    ".vercel/**",
    "coverage/**",
    "cypress/videos/**",
    "cypress/screenshots/**",
    "src/lib/supabase/database.types.ts",
  ]),
]);

export default eslintConfig;
