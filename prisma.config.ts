import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

// Charge .env / .env.local exactement comme Next.js le fait.
loadEnvConfig(process.cwd());

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  // Le CLI (migrations, studio) utilise la connexion DIRECTE (sans pooler).
  // L'app, elle, passe par la connexion poolée (voir src/lib/prisma.ts).
  // Lu sans `env()` pour que `prisma generate` fonctionne même sans base configurée.
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
