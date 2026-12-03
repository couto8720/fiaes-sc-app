import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Temporário: os "any" existem porque src/lib/supabase/database.types.ts está desatualizado
      // (não tem as tabelas dos torneios). Voltar a "error" depois de correr `npm run db:tipos`
      // e corrigir os tipos.
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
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
