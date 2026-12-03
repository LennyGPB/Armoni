import { z } from "zod";

import { MODULE_KEYS } from "@/modules/keys";

/**
 * Options du profil et schémas Zod des réponses, partagés client / serveur.
 * Les listes stockent des clés connues ("disciplined") ou du texte libre (« autre »).
 * Les libellés sont dans messages/*.json → profile.options.*
 */

export const IDENTITIES = [
  "student",
  "employee",
  "freelancer",
  "entrepreneur",
  "developer",
  "trader",
  "manager",
  "teacher",
  "healthcare",
  "craftsman",
  "civilServant",
  "intern",
  "creator",
  "creative",
  "careerChange",
  "jobSeeker",
  "athlete",
  "parent",
  "retired",
] as const;

export const ASPIRATIONS = [
  "disciplined",
  "serene",
  "fit",
  "cultured",
  "investor",
  "creative",
  "organized",
  "entrepreneur",
  "focused",
  "confident",
  "balanced",
  "financiallyFree",
  "healthier",
  "sociable",
  "leader",
  "curious",
] as const;

export const INTERESTS = [
  "spirituality",
  "finance",
  "psychology",
  "business",
  "philosophy",
  "health",
  "science",
  "history",
  "tech",
  "art",
  "fiction",
  "music",
  "sport",
  "travel",
  "cooking",
  "cinema",
  "nature",
  "gaming",
  "selfImprovement",
  "languages",
  "design",
  "photography",
  "crypto",
  "astronomy",
  "fashion",
  "parenting",
] as const;

export const CHRONOTYPES = ["early", "late"] as const;
export const DAILY_TIMES = ["lt30", "30to60", "gt60"] as const;
export const TONES = ["COACH", "BUDDY", "SAGE", "ASSISTANT"] as const;

export type Identity = (typeof IDENTITIES)[number];
export type Aspiration = (typeof ASPIRATIONS)[number];
export type Interest = (typeof INTERESTS)[number];
export type Chronotype = (typeof CHRONOTYPES)[number];
export type DailyTime = (typeof DAILY_TIMES)[number];
export type ToneKey = (typeof TONES)[number];

/** Choix proposés à l'onboarding. Le profil en garde jusqu'à 5 (suggestions acceptées). */
export const MAX_ASPIRATIONS = 3;
export const MAX_STORED_ASPIRATIONS = 5;
export const FREE_TEXT_MAX = 60;

/** Une entrée de liste : une clé connue ou un texte libre court. */
const tag = z.string().trim().min(1).max(FREE_TEXT_MAX);

function uniqueTags(max: number) {
  return z
    .array(tag)
    .max(max)
    .transform((tags) => [...new Set(tags)]);
}

export const rhythmSchema = z.object({
  chronotype: z.enum(CHRONOTYPES).nullable(),
  dailyTime: z.enum(DAILY_TIMES).nullable(),
});
export type Rhythm = z.infer<typeof rhythmSchema>;

/** Lecture tolérante du JSON stocké (`UserProfile.rhythm`). */
export function readRhythm(value: unknown): Rhythm {
  const parsed = rhythmSchema.partial().safeParse(value);
  return {
    chronotype: parsed.success ? (parsed.data.chronotype ?? null) : null,
    dailyTime: parsed.success ? (parsed.data.dailyTime ?? null) : null,
  };
}

// ─── Schémas par étape (onboarding et page Profil) ───────────

export const identityStepSchema = z.object({
  identityTags: z.array(z.enum(IDENTITIES)).max(IDENTITIES.length),
  identity: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .transform((value) => value || null),
});

export const aspirationsStepSchema = z.object({
  aspirations: uniqueTags(MAX_STORED_ASPIRATIONS).pipe(z.array(tag).min(1)),
});

export const interestsStepSchema = z.object({
  interests: uniqueTags(INTERESTS.length + 3),
});

export const rhythmStepSchema = z.object({
  rhythm: rhythmSchema,
});

export const toneStepSchema = z.object({
  tone: z.enum(TONES),
});

export const modulesStepSchema = z.object({
  modules: z
    .array(z.enum(MODULE_KEYS))
    .min(1)
    .transform((keys) => [...new Set(keys)]),
});

export type IdentityStep = z.infer<typeof identityStepSchema>;
export type AspirationsStep = z.infer<typeof aspirationsStepSchema>;
export type InterestsStep = z.infer<typeof interestsStepSchema>;
export type RhythmStep = z.infer<typeof rhythmStepSchema>;
export type ToneStep = z.infer<typeof toneStepSchema>;
export type ModulesStep = z.infer<typeof modulesStepSchema>;

export function isKnownOption<T extends string>(options: readonly T[], value: string): value is T {
  return (options as readonly string[]).includes(value);
}
