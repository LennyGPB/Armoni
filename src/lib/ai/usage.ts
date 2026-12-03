import type { LanguageModelUsage } from "ai";

import { computeCostUsd } from "./pricing";

/** Consommation d'un appel IA, prête à être enregistrée dans `AiCall`. */
export type AiUsage = {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  costUsd: number | null;
  latencyMs: number;
};

export function summarizeUsage(
  model: string,
  usage: LanguageModelUsage,
  latencyMs: number,
): AiUsage {
  const inputTokens = usage.inputTokens ?? 0;
  const outputTokens = usage.outputTokens ?? 0;
  const cacheReadTokens = usage.inputTokenDetails?.cacheReadTokens ?? 0;
  const cacheWriteTokens = usage.inputTokenDetails?.cacheWriteTokens ?? 0;
  const inputNoCache =
    usage.inputTokenDetails?.noCacheTokens ??
    Math.max(0, inputTokens - cacheReadTokens - cacheWriteTokens);
  return {
    model,
    inputTokens,
    outputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    costUsd: computeCostUsd(model, {
      inputNoCache,
      cacheRead: cacheReadTokens,
      cacheWrite: cacheWriteTokens,
      output: outputTokens,
    }),
    latencyMs: Math.round(latencyMs),
  };
}
