import "server-only";

import { generateText, Output } from "ai";
import { z } from "zod";

import en from "../../../../messages/en.json";
import { lookupMessage } from "@/i18n/lookup";
import { prisma } from "@/lib/prisma";
import { limitHighlights } from "@/lib/profile/highlight";
import { readRhythm } from "@/lib/profile/options";
import { readRoutinesSettings } from "@/modules/registry";

import { recordAiCall } from "../calls";
import { AI_MODEL, dumpModel } from "../client";
import { classifyAiError } from "../errors";
import { getUserContext } from "../context";
import { summarizeUsage, type AiUsage } from "../usage";

/**
 * Portrait de l'utilisateur, généré à partir de ses réponses (sortie structurée, validée par Zod).
 * Enregistre le résultat (profil + habitudes proposées) et le coût (AiCall PROFILE).
 */

const PROFILE_TIMEOUT_MS = 45_000;

/** Pas de contraintes min/max dans le schéma envoyé au modèle : elles sont appliquées après. */
const profileOutputSchema = z.object({
  aiSummary: z
    .string()
    .describe("3 to 4 sentences, second person, in the user's language and chosen tone."),
  startTitle: z.string().describe("Starting title, 1 to 3 words, tied to the aspirations."),
  suggestedHabits: z
    .array(z.string())
    .describe("Exactly 3 short daily habits when asked for, otherwise an empty array."),
});

export type GeneratedProfile = {
  aiSummary: string;
  startTitle: string;
  suggestedHabits: string[];
  usage: AiUsage;
};

const LANGUAGE: Record<"fr" | "en", string> = {
  fr: 'French, addressing the user with "tu"',
  en: "English",
};

const DAILY_TIME_LIMIT: Record<string, string> = {
  lt30: "each habit takes 10 minutes or less, all three fit in under 30 minutes a day",
  "30to60": "each habit takes 20 minutes or less",
  gt60: "habits can take up to 30 minutes each",
};

function buildInstructions(input: {
  locale: "fr" | "en";
  toneName: string;
  toneDescription: string;
  withHabits: boolean;
  dailyTime: string | null;
}): string {
  const habits = input.withHabits
    ? `- suggestedHabits: exactly 3 concrete daily habits that move the user toward their aspirations. Each one is 2 to 6 words, starts with a verb, and is realistic for their available time (${
        DAILY_TIME_LIMIT[input.dailyTime ?? ""] ?? "each habit takes 15 minutes or less"
      }). Vary them (body, mind, organisation…) when it fits.`
    : "- suggestedHabits: an empty array.";

  return `You write the opening portrait of a new user of FLUID, a "second brain" app: the user talks, FLUID sorts, plans and follows up.

Write in ${LANGUAGE[input.locale]}, in this tone: ${input.toneName} (${input.toneDescription}).

Return:
- aiSummary: 3 to 4 sentences, second person. Factual: use only what the profile says, linking who they are, who they want to become and how FLUID will help with their active modules. No flattery, no superlatives, no promises, no emojis, no quotes from the profile.
  Wrap the 3 to 5 most meaningful phrases (2 to 5 words each: their goals, key traits, what FLUID will do) in **double asterisks**, for example "tu veux devenir **plus organisé**". Never wrap a whole sentence; use no other formatting.
- startTitle: a starting title of 1 to 3 words tied to their aspirations, like a first rank they will grow from (e.g. "Éveillé", "Apprenti stratège", "Steady Starter"). Capitalized, no punctuation, no emoji.
${habits}`;
}

function clean(value: string, max: number): string {
  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed.length > max ? `${trimmed.slice(0, max - 1).trimEnd()}…` : trimmed;
}

export async function generateProfile(userId: string): Promise<GeneratedProfile> {
  const context = await getUserContext(userId, { withPortrait: false });
  const profile = await prisma.userProfile.findUnique({
    where: { userId },
    select: { rhythm: true },
  });
  const withHabits = context.enabledModules.includes("ROUTINES");
  const started = performance.now();

  try {
    const result = await generateText({
      model: dumpModel(),
      instructions: buildInstructions({
        locale: context.locale,
        toneName: lookupMessage(en, `profile.options.tone.${context.tone}.name`) ?? context.tone,
        toneDescription:
          lookupMessage(en, `profile.options.tone.${context.tone}.description`) ?? "",
        withHabits,
        dailyTime: readRhythm(profile?.rhythm).dailyTime,
      }),
      prompt: `User profile:\n${context.profileText}`,
      output: Output.object({ schema: profileOutputSchema }),
      providerOptions: { anthropic: { effort: "low" } },
      maxOutputTokens: 3000,
      maxRetries: 1,
      timeout: PROFILE_TIMEOUT_MS,
    });

    const usage = summarizeUsage(
      result.response.modelId || AI_MODEL,
      result.totalUsage,
      performance.now() - started,
    );
    const output = result.output;
    // Mots importants : au plus 5 mises en avant, marqueurs mal formés neutralisés.
    const aiSummary = limitHighlights(clean(output.aiSummary, 950), 5);
    const startTitle = clean(output.startTitle.replace(/[.!?«»"]/g, ""), 40);
    const suggestedHabits = withHabits
      ? output.suggestedHabits
          .map((habit) => clean(habit, 80))
          .filter(Boolean)
          .slice(0, 3)
      : [];
    if (!aiSummary || !startTitle) throw new Error("Portrait vide.");

    await prisma.$transaction(async (tx) => {
      await tx.userProfile.upsert({
        where: { userId },
        create: { userId, aiSummary, startTitle },
        update: { aiSummary, startTitle },
      });
      if (withHabits) {
        const routines = await tx.userModule.findUnique({
          where: { userId_key: { userId, key: "ROUTINES" } },
          select: { settings: true },
        });
        const settings = readRoutinesSettings(routines?.settings);
        await tx.userModule.update({
          where: { userId_key: { userId, key: "ROUTINES" } },
          data: { settings: { ...settings, suggestedHabits } },
        });
      }
    });
    await recordAiCall({ userId, kind: "PROFILE", usage });

    return { aiSummary, startTitle, suggestedHabits, usage };
  } catch (error) {
    const aiError = classifyAiError(error);
    console.error("[profile] échec de la génération", { userId, code: aiError.code, error });
    await recordAiCall({ userId, kind: "PROFILE", error: aiError });
    throw aiError;
  }
}
