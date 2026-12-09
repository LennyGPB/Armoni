import { generateText } from "ai";
import { createTranslator } from "next-intl";

import type { Locale } from "@/i18n/config";
import { MODULE_KEYS, type ModuleKey } from "@/modules/keys";

import { AI_MODEL, dumpModel, dumpProviderOptions } from "../client";
import { AiError, classifyAiError } from "../errors";
import { summarizeUsage, type AiUsage } from "../usage";
import { normalizeToolCalls, type RawToolCall } from "./parse";
import { summarizeAction } from "./summary";
import { buildDumpContext, buildUserBlock, DUMP_SYSTEM_PROMPT } from "./prompt";
import { allowedTools, type ProposedAction } from "./schemas";
import {
  buildDumpTools,
  SUGGEST_MODULE_TOOL,
  SUGGEST_MODULE_TOOL_NAME,
  suggestModuleInputSchema,
} from "./tools";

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

/** Une partie du message relève d'un module désactivé : on propose de l'activer. */
export type ModuleSuggestion = { module: ModuleKey; excerpt: string };

export type DumpRunResult = {
  actions: ProposedAction[];
  dropped: number;
  moduleSuggestions: ModuleSuggestion[];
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
  const offModules = MODULE_KEYS.filter((key) => !context.enabledModules.includes(key));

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
      tools: {
        ...buildDumpTools(allowed),
        ...(offModules.length > 0 ? { [SUGGEST_MODULE_TOOL_NAME]: SUGGEST_MODULE_TOOL } : {}),
      },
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

    const moduleSuggestions = parseModuleSuggestions(toolCalls, offModules);
    const { actions, dropped } = normalizeToolCalls(
      toolCalls.filter((call) => call.toolName !== SUGGEST_MODULE_TOOL_NAME),
      {
        now,
        timeZone,
        locale,
        t: (key, values) => t(key, values),
        allowedTools: allowed,
        defaultCurrency: context.defaultCurrency,
      },
    );

    return {
      actions,
      dropped,
      moduleSuggestions,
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

/** Suggestions valides, pour des modules réellement éteints, une seule par module. */
function parseModuleSuggestions(
  toolCalls: RawToolCall[],
  offModules: readonly ModuleKey[],
): ModuleSuggestion[] {
  const byModule = new Map<ModuleKey, ModuleSuggestion>();
  for (const call of toolCalls) {
    if (call.toolName !== SUGGEST_MODULE_TOOL_NAME) continue;
    const parsed = suggestModuleInputSchema.safeParse(call.input);
    if (!parsed.success || !offModules.includes(parsed.data.module)) continue;
    if (byModule.has(parsed.data.module)) continue;
    byModule.set(parsed.data.module, {
      module: parsed.data.module,
      excerpt: parsed.data.excerpt.trim().slice(0, 80),
    });
  }
  return [...byModule.values()];
}
