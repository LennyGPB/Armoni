import type { ComponentType, SVGProps } from "react";
import { z } from "zod";

import {
  BookIcon,
  DumbbellIcon,
  FoodIcon,
  PlaneIcon,
  RepeatIcon,
  WalletIcon,
} from "@/components/ui/icons";
import { MODULE_KEYS, type ModuleKey } from "./keys";

/**
 * Registre des modules : source unique de vérité (nom, couleur, icône, questions d'onboarding).
 * Les écrans de questions (onboarding, activation depuis le profil) sont générés depuis ce fichier.
 *
 * Libellés : messages/*.json → registry.<KEY>.name | description | questions.<id>.label | .options.<option>
 * Une réponse « choix » stocke la clé de l'option, ou le texte libre saisi dans « autre ».
 */

export { MODULE_KEYS, type ModuleKey };

/** Token de couleur du module (classes `text-module-*`, `bg-module-*`). */
export type ModuleTone = "read" | "food" | "trip" | "sport" | "routine" | "budget";

export type ModuleQuestion =
  | { id: string; kind: "single"; options: readonly string[]; allowOther?: boolean }
  | { id: string; kind: "multi"; options: readonly string[]; allowOther?: boolean; max?: number }
  | { id: string; kind: "text"; maxLength: number }
  | { id: string; kind: "number"; min: number; max: number }
  /** Liste courte de titres de livres, avec autocomplétion Open Library. */
  | { id: string; kind: "books"; maxItems: number }
  /** Objectif d'épargne : nom, montant, échéance (mois). */
  | { id: string; kind: "goal" };

export type ModuleDefinition = {
  key: ModuleKey;
  tone: ModuleTone;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  onboardingQuestions: readonly ModuleQuestion[];
  /** Découpage en écrans d'onboarding : 1 à 2 questions par écran (ids de questions). */
  screens: readonly (readonly string[])[];
  /** Pages du module (absent tant que le module n'est pas développé). */
  routes?: { main: `/${string}` };
};

export const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "CAD"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const MODULES: Record<ModuleKey, ModuleDefinition> = {
  READING: {
    key: "READING",
    tone: "read",
    routes: { main: "/reading" },
    icon: BookIcon,
    onboardingQuestions: [
      { id: "favoriteBooks", kind: "books", maxItems: 3 },
      { id: "format", kind: "multi", options: ["paper", "ereader", "audio"] },
      { id: "pace", kind: "single", options: ["weekly", "monthly", "less"] },
    ],
    screens: [["favoriteBooks"], ["format", "pace"]],
  },
  FOOD: {
    key: "FOOD",
    tone: "food",
    icon: FoodIcon,
    routes: { main: "/food" },
    onboardingQuestions: [
      {
        id: "diet",
        kind: "single",
        options: ["omnivore", "vegetarian", "vegan", "halal", "kosher", "noPork"],
        allowOther: true,
      },
      { id: "avoid", kind: "text", maxLength: 200 },
      {
        id: "goal",
        kind: "multi",
        options: ["healthy", "bulk", "weightLoss", "cheapFast", "pleasure"],
      },
      { id: "cookingLevel", kind: "single", options: ["beginner", "intermediate", "advanced"] },
      { id: "maxTime", kind: "single", options: ["lt15", "15to30", "30to60", "gt60"] },
    ],
    screens: [["diet", "avoid"], ["goal"], ["cookingLevel", "maxTime"]],
  },
  TRAVEL: {
    key: "TRAVEL",
    tone: "trip",
    icon: PlaneIcon,
    routes: { main: "/travel" },
    onboardingQuestions: [
      { id: "style", kind: "multi", options: ["adventure", "relax", "culture", "nature", "city"] },
      { id: "budget", kind: "single", options: ["lt500", "500to1500", "1500to3000", "gt3000"] },
      {
        id: "frequency",
        kind: "single",
        options: ["rarely", "yearly", "fewPerYear", "monthly"],
      },
    ],
    screens: [["style"], ["budget", "frequency"]],
  },
  SPORT: {
    key: "SPORT",
    tone: "sport",
    icon: DumbbellIcon,
    routes: { main: "/sport" },
    onboardingQuestions: [
      {
        id: "goal",
        kind: "multi",
        options: ["fitness", "muscle", "weightLoss", "endurance", "flexibility"],
      },
      { id: "level", kind: "single", options: ["beginner", "intermediate", "advanced"] },
      { id: "equipment", kind: "single", options: ["none", "dumbbells", "gym"] },
      { id: "sessionsPerWeek", kind: "number", min: 0, max: 14 },
    ],
    screens: [
      ["goal", "level"],
      ["equipment", "sessionsPerWeek"],
    ],
  },
  ROUTINES: {
    key: "ROUTINES",
    tone: "routine",
    icon: RepeatIcon,
    routes: { main: "/routines" },
    // Pas de question : l'IA propose 3 habitudes à partir des aspirations.
    onboardingQuestions: [],
    screens: [],
  },
  BUDGET: {
    key: "BUDGET",
    tone: "budget",
    icon: WalletIcon,
    routes: { main: "/budget" },
    onboardingQuestions: [
      { id: "currency", kind: "single", options: CURRENCIES },
      {
        id: "watch",
        kind: "multi",
        options: ["groceries", "outings", "subscriptions", "transport", "shopping", "other"],
      },
      { id: "savingsGoal", kind: "goal" },
    ],
    screens: [["currency", "watch"], ["savingsGoal"]],
  },
};

export const MODULE_LIST: ModuleDefinition[] = MODULE_KEYS.map((key) => MODULES[key]);

/** Écran `index` d'un module : ses questions, dans l'ordre. */
export function screenQuestions(key: ModuleKey, index: number): ModuleQuestion[] {
  const ids = MODULES[key].screens[index] ?? [];
  return MODULES[key].onboardingQuestions.filter((question) => ids.includes(question.id));
}

export function hasQuestions(key: ModuleKey): boolean {
  return MODULES[key].onboardingQuestions.length > 0;
}

// ─── Validation des réponses ─────────────────────────────────

const choice = z.string().trim().min(1).max(80);

/** Couvertures acceptées : Google Books et Open Library (les seules sources du catalogue). */
export const COVER_HOSTS =
  /^https:\/\/(books\.google\.com|books\.googleusercontent\.com|covers\.openlibrary\.org)\//;

/** Couverture d'une source non autorisée (ex. ancien test) : ignorée plutôt que de perdre le livre. */
const coverSchema = z.string().max(500).regex(COVER_HOSTS).nullable().catch(null);

/**
 * Livre (module Lecture) : titre, auteur et URL de couverture si connus.
 * Accepte aussi les anciens formats (titre seul, ou `coverId` Open Library) et les convertit.
 */
export const bookSchema = z.union([
  z
    .string()
    .trim()
    .min(1)
    .max(160)
    .transform((title) => ({ title, author: null, cover: null })),
  // Ancien format Open Library (`coverId`) : testé avant le format actuel, qui ignorerait la clé.
  z
    .object({
      title: z.string().trim().min(1).max(160),
      author: z.string().trim().max(120).nullable(),
      coverId: z.number().int().positive().nullable(),
    })
    .transform(({ title, author, coverId }) => ({
      title,
      author,
      cover: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : null,
    })),
  z.object({
    title: z.string().trim().min(1).max(160),
    author: z.string().trim().max(120).nullable(),
    cover: coverSchema,
  }),
]);
export type Book = z.output<typeof bookSchema>;

/** Lecture tolérante d'une liste de livres stockée (formats ancien et nouveau). */
export function readBooks(value: unknown): Book[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = bookSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

export const savingsGoalSchema = z.object({
  name: z.string().trim().max(60),
  amount: z.number().positive().max(1_000_000_000).nullable(),
  /** Échéance "YYYY-MM". */
  deadline: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .nullable(),
});
export type SavingsGoal = z.infer<typeof savingsGoalSchema>;

export function questionSchema(question: ModuleQuestion): z.ZodType {
  switch (question.kind) {
    case "single":
      return question.allowOther ? choice : z.enum(question.options as [string, ...string[]]);
    case "multi": {
      const item = question.allowOther ? choice : z.enum(question.options as [string, ...string[]]);
      // Une ancienne réponse en choix unique (texte) devient une liste d'un élément.
      return z.preprocess(
        (value) => (typeof value === "string" ? [value] : value),
        z
          .array(item)
          .max(question.max ?? question.options.length + 2)
          .transform((values) => [...new Set(values)]),
      );
    }
    case "text":
      return z.string().trim().max(question.maxLength);
    case "number":
      return z.number().int().min(question.min).max(question.max);
    case "books":
      return z.array(bookSchema).max(question.maxItems);
    case "goal":
      return savingsGoalSchema;
  }
}

/** Schéma des réponses d'un module : chaque question est facultative (on peut passer). */
export function moduleAnswersSchema(key: ModuleKey) {
  const shape: Record<string, z.ZodType> = {};
  for (const question of MODULES[key].onboardingQuestions) {
    shape[question.id] = questionSchema(question).optional();
  }
  return z.object(shape);
}

export type ModuleAnswers = Record<string, unknown>;

// ─── Réglages typés utiles ailleurs ──────────────────────────

export const routineHabitSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(80),
});
export type RoutineHabit = z.infer<typeof routineHabitSchema>;

export const routinesSettingsSchema = z.object({
  /** Habitudes proposées par l'IA (onboarding), pas encore choisies. */
  suggestedHabits: z.array(z.string().trim().min(1).max(80)).max(5).default([]),
  /** Habitudes que l'utilisateur garde. */
  habits: z.array(routineHabitSchema).max(20).default([]),
});
export type RoutinesSettings = z.infer<typeof routinesSettingsSchema>;

export function readRoutinesSettings(value: unknown): RoutinesSettings {
  const parsed = routinesSettingsSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : { suggestedHabits: [], habits: [] };
}

/** Devise par défaut : celle du module Budget, sinon déduite de la langue et du fuseau. */
export function defaultCurrency(locale: string, timeZone: string): Currency {
  if (timeZone === "Europe/London") return "GBP";
  if (timeZone === "Europe/Zurich") return "CHF";
  if (locale === "en" && timeZone.startsWith("America/")) {
    return timeZone === "America/Toronto" || timeZone === "America/Vancouver" ? "CAD" : "USD";
  }
  return "EUR";
}

export function readBudgetCurrency(settings: unknown): Currency | null {
  const parsed = z.object({ currency: z.enum(CURRENCIES) }).safeParse(settings);
  return parsed.success ? parsed.data.currency : null;
}
