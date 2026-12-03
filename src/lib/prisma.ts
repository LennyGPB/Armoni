import "server-only";

import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "@/generated/prisma/client";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL manquante : copie .env.example en .env.local et remplis-la.");
  }

  // Connexion poolée Neon (via WebSocket) pour le runtime serverless.
  const adapter = new PrismaNeon({ connectionString });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

/**
 * Singleton : évite d'ouvrir un nouveau pool à chaque hot-reload en dev.
 * Après `prisma generate` (nouvelle migration), la classe PrismaClient change :
 * on recrée alors le client au lieu de réutiliser l'ancien, qui ignore les nouveaux modèles.
 */
const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createPrismaClient>;
  prismaClass?: typeof PrismaClient;
};

const cached = globalForPrisma.prismaClass === PrismaClient ? globalForPrisma.prisma : undefined;
if (globalForPrisma.prisma && !cached) void globalForPrisma.prisma.$disconnect();

export const prisma = cached ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaClass = PrismaClient;
}
