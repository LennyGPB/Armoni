/** Clés des modules : miroir de l'enum Prisma `ModuleKey` (importable côté client). */
export const MODULE_KEYS = ["READING", "FOOD", "TRAVEL", "SPORT", "ROUTINES", "BUDGET"] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

export function isModuleKey(value: unknown): value is ModuleKey {
  return typeof value === "string" && (MODULE_KEYS as readonly string[]).includes(value);
}
