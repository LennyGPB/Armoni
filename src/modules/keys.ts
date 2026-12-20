/**
 * Clés des modules du web (importable côté client). L'enum Prisma en compte d'autres, propres à
 * l'app mobile (MENTAL, SLEEP, PETS, COUPLE) : toute clé lue en base passe par `isModuleKey`.
 */
export const MODULE_KEYS = ["READING", "FOOD", "TRAVEL", "SPORT", "ROUTINES", "BUDGET"] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

export function isModuleKey(value: unknown): value is ModuleKey {
  return typeof value === "string" && (MODULE_KEYS as readonly string[]).includes(value);
}

/** Les modules que le web sait afficher, parmi ceux lus en base. */
export function knownModules<T extends { key: string }>(rows: T[]): (T & { key: ModuleKey })[] {
  return rows.filter((row): row is T & { key: ModuleKey } => isModuleKey(row.key));
}
