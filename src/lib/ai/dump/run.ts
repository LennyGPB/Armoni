import { generateText } from "ai";
import { createTranslator } from "next-intl";

import type { Locale } from "@/i18n/config";
import type { ModuleKey } from "@/modules/keys";

import { AI_MODEL, dumpModel, dumpProviderOptions } from "../client";
import { AiError, classifyAiError } from "../errors";
import { summarizeUsage, type AiUsage } from "../usage";
import { normalizeToolCalls, type RawToolCall } from "./parse";
import { summarizeAction } from "./summary";
import { buildDumpContext, buildUserBlock, DUMP_SYSTEM_PROMPT } from "./prompt";
import { allowedTools, type ProposedAction } from "./schemas";
import { buildDumpTools } from "./tools";

/**
 * Pipeline complet d'un dump texte : appel du modèle → normalisation → coût.
 * Ne touche pas la base (c'est le rôle des Server Actions) : utilisable tel quel par l'eval.
 */

export const DUMP_TIMEOUT_MS = 30_000;

/** Ce que le dump sait de l'utilisateur (voir `getUserContext`). */
export type DumpUserContext = {
  /** Bloc compact décrivant le profil, en anglais (stable d'un appel à l'autre). */
  profileText: string;
  enabledModules: readonly ModuleKey[];
  defaultCurrency: string;
};

export type DumpRunResult = {
  actions: ProposedAction[];
  dropped: number;
  usage: AiUsage;
  raw: {
    text: string;
    finishReason: string;
    toolCalls: RawToolCall[];
  };
};

const cached = { anthropic: { cacheControl: { type: "ephemeral" } } } as const;

/** Recalcule les résumés (ex. actions ajoutées ou complétées par un module après l'analyse). */
export async function summarizeActions(
  actions: ProposedAction[],
  locale: Locale,
): Promise<ProposedAction[]> {
  const t = await loadSummaryTranslator(locale);
  return actions.map((action) => ({
    ...action,
    summary: summarizeAction(action, (key, values) => t(key, values), locale),
  }));
}

async function loadSummaryTranslator(locale: Locale) {
  const messages = (await import(`../../../../messages/${locale}.json`)).default;
  return createTranslator({ locale, messages, namespace: "dump.summary" });
}

export async function runDump({
  input,
  locale,
  timeZone,
  context,
  now = new Date(),
}: {
  input: string;
  locale: Locale;
  timeZone: string;
  context: DumpUserContext;
  now?: Date;
}): Promise<DumpRunResult> {
  const started = performance.now();
  const t = await loadSummaryTranslator(locale);
  const allowed = allowedTools(context.enabledModules);

  try {
    const result = await generateText({
      model: dumpModel(),
      // Ordre envoyé : outils → consignes → profil → date. Deux points de cache :
      // 1. outils + consignes : partagé par tous les utilisateurs ayant les mêmes modules ;
      // 2. profil : réutilisé si l'utilisateur refait un dump dans les 5 minutes.
      instructions: [
        { role: "system", content: DUMP_SYSTEM_PROMPT, providerOptions: cached },
        { role: "system", content: buildUserBlock(context.profileText), providerOptions: cached },
        { role: "system", content: buildDumpContext({ now, timeZone, locale }) },
      ],
      messages: [{ role: "user", content: input }],
      tools: buildDumpTools(allowed),
      toolChoice: "auto",
      providerOptions: dumpProviderOptions(),
      maxOutputTokens: 4000,
      maxRetries: 1,
      timeout: DUMP_TIMEOUT_MS,
    });

    if (result.finishReason === "content-filter") {
      throw new AiError("refused", "Le modèle a refusé la demande.");
    }

    const toolCalls: RawToolCall[] = result.toolCalls.map((call) => ({
      toolName: call.toolName,
      input: call.input,
    }));

    if (result.finishReason === "length" && toolCalls.length === 0) {
      throw new AiError("invalid_response", "Réponse tronquée sans action.");
    }

    const { actions, dropped } = normalizeToolCalls(toolCalls, {
      now,
      timeZone,
      locale,
      t: (key, values) => t(key, values),
      allowedTools: allowed,
      defaultCurrency: context.defaultCurrency,
    });

    return {
      actions,
      dropped,
      usage: summarizeUsage(
        result.response.modelId || AI_MODEL,
        result.totalUsage,
        performance.now() - started,
      ),
      raw: { text: result.text, finishReason: result.finishReason, toolCalls },
    };
  } catch (error) {
    throw classifyAiError(error);
  }
}
