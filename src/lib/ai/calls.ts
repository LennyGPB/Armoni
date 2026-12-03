import "server-only";

import type { AiCallKind } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

import { AI_MODEL } from "./client";
import type { AiError } from "./errors";
import type { AiUsage } from "./usage";

/** Enregistre un appel IA (réussi ou non) pour le suivi des coûts. Renvoie son id. */
export async function recordAiCall(input: {
  userId: string;
  kind: AiCallKind;
  usage?: AiUsage;
  error?: AiError;
}): Promise<string> {
  const { usage, error } = input;
  const call = await prisma.aiCall.create({
    data: {
      userId: input.userId,
      kind: input.kind,
      model: usage?.model ?? AI_MODEL,
      inputTokens: usage?.inputTokens,
      outputTokens: usage?.outputTokens,
      cacheReadTokens: usage?.cacheReadTokens,
      cacheWriteTokens: usage?.cacheWriteTokens,
      costUsd: usage?.costUsd,
      latencyMs: usage?.latencyMs,
      error: error ? `${error.code}: ${error.message}`.slice(0, 1000) : null,
    },
    select: { id: true },
  });
  return call.id;
}
