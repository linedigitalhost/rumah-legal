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
    // Prisma Client hasil generate
    "src/generated/**",
    // Hasil bundel seed (npm run build:seed)
    "dist/**",
  ]),
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/zod.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "zod",
              message:
                'Impor `z` dari "@/lib/zod" agar mode jitless (tanpa eval, sesuai CSP) aktif.',
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
