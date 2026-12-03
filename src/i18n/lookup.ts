/**
 * Lecture d'un libellé par chemin dynamique ("registry.FOOD.questions.diet.label").
 * Pour les clés construites depuis des données (registre des modules, options du profil),
 * que le typage strict de next-intl ne peut pas vérifier. Un test vérifie que toutes
 * ces clés existent en FR et en EN (src/modules/registry.test.ts).
 */
export function lookupMessage(messages: unknown, path: string): string | undefined {
  let node: unknown = messages;
  for (const segment of path.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    node = (node as Record<string, unknown>)[segment];
  }
  return typeof node === "string" ? node : undefined;
}

/** Libellé d'une option connue, ou la valeur telle quelle (texte libre saisi dans « autre »). */
export function optionLabel(messages: unknown, basePath: string, value: string): string {
  return lookupMessage(messages, `${basePath}.${value}`) ?? value;
}
