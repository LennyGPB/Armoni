import "server-only";

import { generateText, Output } from "ai";

import en from "../../../../messages/en.json";
import type { Locale } from "@/i18n/config";
import { lookupMessage } from "@/i18n/lookup";
import type { BriefFacts } from "@/lib/daily/facts-schema";
import type { ToneKey } from "@/lib/profile/options";

import { AI_MODEL, dumpModel } from "../client";
import { classifyAiError, type AiError } from "../errors";
import { summarizeUsage, type AiUsage } from "../usage";
import { checkBriefFidelity, describeIssues, type FidelityIssue } from "./fidelity";
import { briefInstructions, briefPrompt } from "./prompt";
import { briefContentSchema, briefOutputSchema, type BriefContent } from "./schema";

export type BriefWriterInput = {
  facts: BriefFacts;
  profileText: string;
  tone: ToneKey;
  locale: Locale;
};

export type BriefAttempt =
  | { ok: true; content: BriefContent; usage: AiUsage; issues: FidelityIssue[] }
  | { ok: false; error: AiError; usage?: undefined; issues?: undefined };

function toneDescription(tone: ToneKey): string {
  const name = lookupMessage(en, `profile.options.tone.${tone}.name`) ?? tone;
  const description = lookupMessage(en, `profile.options.tone.${tone}.description`) ?? "";
  return `${name} (${description})`;
}

/** Un appel au modèle, puis vérification de fidélité (les problèmes sont renvoyés, pas levés). */
export async function writeBrief(
  input: BriefWriterInput,
  feedback?: string,
): Promise<BriefAttempt> {
  const started = performance.now();
  try {
    const result = await generateText({
      model: dumpModel(),
      instructions: briefInstructions(input.locale, toneDescription(input.tone)),
      prompt:
        briefPrompt(input.profileText, input.facts) +
        (feedback
          ? `\n\nYour previous draft broke the rules: ${feedback}. Rewrite it, using only the facts.`
          : ""),
      output: Output.object({ schema: briefOutputSchema }),
      providerOptions: { anthropic: { effort: "low" } },
      maxOutputTokens: 700,
      maxRetries: 1,
      timeout: 30_000,
    });
    const usage = summarizeUsage(
      result.response.modelId || AI_MODEL,
      result.totalUsage,
      performance.now() - started,
    );
    const raw = result.output;
    const content = briefContentSchema.parse({
      greeting: raw.greeting.trim().slice(0, 80),
      text: raw.text.trim().slice(0, 900),
      highlights: raw.highlights
        .slice(0, 3)
        .map((highlight) => ({ ...highlight, text: highlight.text.trim().slice(0, 140) })),
    });
    return { ok: true, content, usage, issues: checkBriefFidelity(content, input.facts) };
  } catch (error) {
    return { ok: false, error: classifyAiError(error) };
  }
}

export type BriefWriteResult = {
  /** null : échec ou infidélité persistante → texte de secours sans IA. */
  content: BriefContent | null;
  attempts: BriefAttempt[];
};

/** Rédaction avec une seconde chance si la première version cite un élément absent des faits. */
export async function writeFaithfulBrief(input: BriefWriterInput): Promise<BriefWriteResult> {
  const first = await writeBrief(input);
  if (!first.ok) return { content: null, attempts: [first] };
  if (first.issues.length === 0) return { content: first.content, attempts: [first] };
  const second = await writeBrief(input, describeIssues(first.issues));
  const content = second.ok && second.issues.length === 0 ? second.content : null;
  return { content, attempts: [first, second] };
}
