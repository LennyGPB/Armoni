import type { ProposedAction } from "../schemas";
import type { ExpectedAction, FieldMatcher } from "./cases";

/** Minuscules, sans accents ni ligatures : « Œufs » → « oeufs ». */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function fieldMatches(actual: unknown, matcher: FieldMatcher): boolean {
  if (matcher === null) return actual === null || actual === undefined;
  if (typeof matcher === "number") {
    return typeof actual === "number" && Math.abs(actual - matcher) < 0.001;
  }
  if (typeof matcher === "object" && !Array.isArray(matcher)) return actual === matcher.exact;
  if (typeof actual !== "string" && !Array.isArray(actual)) return false;
  const haystack = normalizeText(Array.isArray(actual) ? actual.join(" ") : actual);
  const needles = Array.isArray(matcher) ? matcher : [matcher];
  return needles.some((needle) => haystack.includes(normalizeText(needle)));
}

/** Champs qui ne correspondent pas (vide = l'action correspond). */
export function mismatchedFields(actual: ProposedAction, expected: ExpectedAction): string[] {
  if (actual.tool !== expected.tool) return ["tool"];
  const args: Record<string, unknown> = actual.args;
  return Object.entries(expected.args ?? {})
    .filter(([key, matcher]) => !fieldMatches(args[key], matcher))
    .map(([key]) => key);
}

export type CaseVerdict = {
  pass: boolean;
  /** Attendus sans correspondance, avec le meilleur candidat du même outil. */
  missing: { expected: ExpectedAction; closest?: ProposedAction; fields: string[] }[];
  /** Actions obtenues en trop. */
  extra: ProposedAction[];
};

/** Appariement glouton : chaque attendue prend la première obtenue compatible encore libre. */
export function judgeCase(actual: ProposedAction[], expected: ExpectedAction[]): CaseVerdict {
  const free = new Set(actual.map((_, index) => index));
  const missing: CaseVerdict["missing"] = [];

  for (const exp of expected) {
    const match = [...free].find((index) => mismatchedFields(actual[index], exp).length === 0);
    if (match !== undefined) {
      free.delete(match);
      continue;
    }
    const closestIndex = [...free].find((index) => actual[index].tool === exp.tool);
    const closest = closestIndex !== undefined ? actual[closestIndex] : undefined;
    if (closestIndex !== undefined) free.delete(closestIndex);
    missing.push({
      expected: exp,
      closest,
      fields: closest ? mismatchedFields(closest, exp) : ["tool"],
    });
  }

  const extra = [...free].map((index) => actual[index]);
  return { pass: missing.length === 0 && extra.length === 0, missing, extra };
}
