import en from "../../../messages/en.json";
import { lookupMessage, optionLabel } from "@/i18n/lookup";
import { stripHighlights } from "@/lib/profile/highlight";
import { readRhythm, type ToneKey } from "@/lib/profile/options";
import { MODULE_KEYS, type ModuleKey } from "@/modules/keys";
import {
  MODULES,
  readBooks,
  readRoutinesSettings,
  savingsGoalSchema,
  type ModuleQuestion,
} from "@/modules/registry";

/**
 * Mise en forme du contexte utilisateur (fonction pure, sans base) : utilisée par
 * `getUserContext` et par l'eval du dump, pour tester exactement ce que voit le modèle.
 * Rédigée en anglais (libellés EN) : stable et compacte, quelle que soit la langue d'affichage.
 */

export type UserContextData = {
  aiSummary: string | null;
  identityTags: string[];
  identity: string | null;
  aspirations: string[];
  interests: string[];
  rhythm: unknown;
  tone: ToneKey;
  modules: { key: ModuleKey; enabled: boolean; settings: unknown }[];
};

const label = (path: string, value: string) => optionLabel(en, path, value);

function formatAnswer(key: ModuleKey, question: ModuleQuestion, value: unknown): string | null {
  const base = `registry.${key}.questions.${question.id}.options`;
  switch (question.kind) {
    case "single":
      return typeof value === "string" && value ? label(base, value) : null;
    case "multi": {
      const values = typeof value === "string" ? [value] : Array.isArray(value) ? value : [];
      return values.length ? values.map((v) => label(base, String(v))).join(", ") : null;
    }
    case "text":
      return typeof value === "string" && value.trim() ? value.trim() : null;
    case "number":
      return typeof value === "number" ? String(value) : null;
    case "books": {
      const books = readBooks(value);
      return books.length
        ? books.map((b) => (b.author ? `${b.title} by ${b.author}` : b.title)).join("; ")
        : null;
    }
    case "goal": {
      const goal = savingsGoalSchema.safeParse(value);
      if (!goal.success || !goal.data.name) return null;
      const parts = [goal.data.name];
      if (goal.data.amount) parts.push(String(goal.data.amount));
      if (goal.data.deadline) parts.push(`by ${goal.data.deadline}`);
      return parts.join(", ");
    }
  }
}

export function describeModule(key: ModuleKey, settings: unknown): string {
  const name = lookupMessage(en, `registry.${key}.name`) ?? key;
  const answers = (typeof settings === "object" && settings !== null ? settings : {}) as Record<
    string,
    unknown
  >;
  const details: string[] = [];
  for (const question of MODULES[key].onboardingQuestions) {
    const formatted = formatAnswer(key, question, answers[question.id]);
    if (!formatted) continue;
    const questionLabel = lookupMessage(en, `registry.${key}.questions.${question.id}.short`);
    details.push(`${questionLabel ?? question.id}: ${formatted}`);
  }
  if (key === "ROUTINES") {
    const habits = readRoutinesSettings(settings).habits.map((habit) => habit.name);
    if (habits.length) details.push(`habits they keep: ${habits.join(", ")}`);
  }
  return details.length ? `${name} (${details.join("; ")})` : name;
}

export function formatUserContext(data: UserContextData): {
  profileText: string;
  enabledModules: ModuleKey[];
} {
  const enabled = MODULE_KEYS.filter((key) =>
    data.modules.some((module) => module.key === key && module.enabled),
  );
  const settingsOf = (key: ModuleKey) => data.modules.find((m) => m.key === key)?.settings;

  const lines: string[] = [];
  if (data.aiSummary) lines.push(`- Portrait: ${stripHighlights(data.aiSummary)}`);
  const identity = [
    ...data.identityTags.map((tag) => label("profile.options.identity", tag)),
    ...(data.identity ? [`"${data.identity}"`] : []),
  ];
  if (identity.length) lines.push(`- Who they are: ${identity.join(", ")}`);
  if (data.aspirations.length) {
    lines.push(
      `- Wants to become: ${data.aspirations.map((a) => label("profile.options.aspirations", a)).join("; ")}`,
    );
  }
  if (data.interests.length) {
    lines.push(
      `- Interests: ${data.interests.map((i) => label("profile.options.interests", i)).join(", ")}`,
    );
  }
  const rhythm = readRhythm(data.rhythm);
  const rhythmParts = [
    rhythm.chronotype ? label("profile.options.chronotype", rhythm.chronotype) : null,
    rhythm.dailyTime
      ? `${label("profile.options.dailyTime", rhythm.dailyTime)} a day for themselves`
      : null,
  ].filter(Boolean);
  if (rhythmParts.length) lines.push(`- Rhythm: ${rhythmParts.join("; ")}`);
  lines.push(
    `- Preferred tone: ${lookupMessage(en, `profile.options.tone.${data.tone}.name`) ?? data.tone}`,
  );
  lines.push(
    `- Active modules: ${enabled.length ? enabled.map((key) => describeModule(key, settingsOf(key))).join("; ") : "none"}`,
  );
  const inactive = MODULE_KEYS.filter((key) => !enabled.includes(key));
  if (inactive.length) {
    lines.push(
      `- Inactive modules: ${inactive.map((key) => lookupMessage(en, `registry.${key}.name`) ?? key).join(", ")}`,
    );
  }
  return { profileText: lines.join("\n"), enabledModules: enabled };
}
