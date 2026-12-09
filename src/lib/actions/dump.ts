"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { defaultTimeZone, isTimeZone, TIME_ZONE_COOKIE } from "@/i18n/config";
import { recordAiCall } from "@/lib/ai/calls";
import { getUserContext } from "@/lib/ai/context";
import { actionToItem } from "@/lib/ai/dump/items";
import { runDump, summarizeActions, type ModuleSuggestion } from "@/lib/ai/dump/run";
import {
  isModuleAction,
  isSuggestionAction,
  MAX_INPUT_LENGTH,
  proposedActionsSchema,
  type ItemAction,
  type ModuleAction,
  type ProposedAction,
  type SuggestionAction,
} from "@/lib/ai/dump/schemas";
import { classifyAiError, type AiErrorCode } from "@/lib/ai/errors";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { applyProfileSuggestion } from "@/lib/profile/apply";
import { MODULE_SERVER, moduleToolFor } from "@/modules/registry.server";

/**
 * Le dump : l'IA PROPOSE (createDump), l'utilisateur VALIDE, le serveur EXÉCUTE (confirmDump).
 * Toutes les entrées sont revalidées ici, la session est vérifiée à chaque appel.
 */

const RATE_LIMIT_PER_HOUR = 30;

export type DumpActionError =
  "unauthorized" | "empty" | "too_long" | "quota" | "not_found" | "invalid_actions" | AiErrorCode;

export type CreateDumpResult =
  | {
      ok: true;
      dumpId: string;
      actions: ProposedAction[];
      dropped: number;
      moduleSuggestions: ModuleSuggestion[];
    }
  | { ok: false; error: DumpActionError };

export type ConfirmDumpResult =
  { ok: true; count: number; profileUpdates: number } | { ok: false; error: DumpActionError };

export type CancelDumpResult = { ok: true } | { ok: false; error: DumpActionError };

const createDumpInput = z.object({
  text: z.string().trim().min(1, "empty").max(MAX_INPUT_LENGTH, "too_long"),
});

const dumpIdSchema = z.string().min(1).max(64);

/** Sortie brute du modèle (contenu inconnu) → JSON sérialisable pour Prisma. */
function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

/**
 * Fuseau : celui enregistré sur l'utilisateur (choisi dans le profil, ou détecté la première fois),
 * sinon celui du navigateur, sinon le défaut.
 */
async function resolveTimeZone(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { timeZone: true } });
  if (user?.timeZone && isTimeZone(user.timeZone)) return user.timeZone;
  const detected = (await cookies()).get(TIME_ZONE_COOKIE)?.value;
  if (isTimeZone(detected)) {
    await prisma.user.update({ where: { id: userId }, data: { timeZone: detected } });
    return detected;
  }
  return defaultTimeZone;
}

export async function createDump(raw: unknown): Promise<CreateDumpResult> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: "unauthorized" };

  const parsed = createDumpInput.safeParse(raw);
  if (!parsed.success) {
    const tooLong = parsed.error.issues.some((issue) => issue.message === "too_long");
    return { ok: false, error: tooLong ? "too_long" : "empty" };
  }
  const input = parsed.data.text;

  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await prisma.dump.count({ where: { userId, createdAt: { gte: since } } });
  if (recent >= RATE_LIMIT_PER_HOUR) return { ok: false, error: "quota" };

  const [locale, timeZone] = await Promise.all([getLocale(), resolveTimeZone(userId)]);
  const context = await getUserContext(userId, { timeZone });

  // L'entrée est enregistrée AVANT l'appel IA : elle n'est jamais perdue, même en cas d'échec.
  const dump = await prisma.dump.create({
    data: { userId, input, inputType: "TEXT", status: "PENDING" },
    select: { id: true },
  });

  let result: Awaited<ReturnType<typeof runDump>>;
  try {
    result = await runDump({ input, locale, timeZone, context });
  } catch (error) {
    const aiError = classifyAiError(error);
    console.error("[dump] échec de l'analyse", { dumpId: dump.id, code: aiError.code, error });
    const aiCallId = await recordAiCall({ userId, kind: "DUMP", error: aiError });
    await prisma.dump.update({
      where: { id: dump.id },
      data: {
        status: "FAILED",
        aiCallId,
        error: `${aiError.code}: ${aiError.message}`.slice(0, 1000),
      },
    });
    return { ok: false, error: aiError.code };
  }

  const aiCallId = await recordAiCall({ userId, kind: "DUMP", usage: result.usage });

  // Modules actifs : complètent les actions (ex. Lecture : livre retrouvé, carte « Ajouter à ta bibliothèque ? »).
  let enrichedActions = result.actions;
  for (const key of context.enabledModules) {
    const enrich = MODULE_SERVER[key]?.enrichDump;
    if (!enrich) continue;
    try {
      enrichedActions = await enrich({ userId, locale, timeZone }, enrichedActions);
    } catch (error) {
      console.warn(`[dump] enrichissement ${key} impossible`, error);
    }
  }
  if (enrichedActions !== result.actions) {
    enrichedActions = await summarizeActions(enrichedActions, locale);
  }

  // Les suggestions de profil sont enregistrées tout de suite (PENDING) : elles restent
  // visibles sur /profile même si le dump n'est pas validé.
  const actions = await Promise.all(
    enrichedActions.map(async (action): Promise<ProposedAction> => {
      if (!isSuggestionAction(action)) return action;
      const suggestion = await prisma.profileSuggestion.create({
        data: {
          userId,
          field: action.args.field,
          proposedValue: action.args.value,
          reason: action.args.reason,
          sourceDumpId: dump.id,
        },
        select: { id: true },
      });
      return { ...action, args: { ...action.args, suggestionId: suggestion.id } };
    }),
  );

  await prisma.dump.update({
    where: { id: dump.id },
    data: {
      proposedActions: toJson(actions),
      rawOutput: toJson(result.raw),
      aiCallId,
      // Rien à ranger : le dump est clos d'office.
      status: actions.length > 0 ? "PENDING" : "CANCELLED",
    },
  });
  return {
    ok: true,
    dumpId: dump.id,
    actions,
    dropped: result.dropped,
    moduleSuggestions: result.moduleSuggestions,
  };
}

const confirmDumpInput = z.object({
  dumpId: dumpIdSchema,
  actions: proposedActionsSchema.min(1),
});

export async function confirmDump(dumpId: unknown, actions: unknown): Promise<ConfirmDumpResult> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: "unauthorized" };

  const parsed = confirmDumpInput.safeParse({ dumpId, actions });
  if (!parsed.success) return { ok: false, error: "invalid_actions" };

  const dump = await prisma.dump.findFirst({
    where: { id: parsed.data.dumpId, userId },
    select: {
      id: true,
      status: true,
      user: { select: { timeZone: true } },
      suggestions: { where: { status: "PENDING" }, select: { id: true } },
    },
  });
  if (!dump || dump.status !== "PENDING") return { ok: false, error: "not_found" };

  const itemActions = parsed.data.actions.filter(
    (action): action is ItemAction => !isSuggestionAction(action) && !isModuleAction(action),
  );
  const moduleActions = parsed.data.actions.filter(isModuleAction);
  const accepted = parsed.data.actions.filter(isSuggestionAction);
  // Une suggestion ne peut être acceptée que si elle appartient à ce dump et est encore en attente.
  const pendingIds = new Set(dump.suggestions.map((s) => s.id));
  if (accepted.some((a) => !a.args.suggestionId || !pendingIds.has(a.args.suggestionId))) {
    return { ok: false, error: "invalid_actions" };
  }
  const acceptedIds = new Set(accepted.map((a) => a.args.suggestionId));
  const dismissedIds = [...pendingIds].filter((id) => !acceptedIds.has(id));

  const timeZone =
    dump.user.timeZone && isTimeZone(dump.user.timeZone) ? dump.user.timeZone : defaultTimeZone;
  const locale = (await getLocale()) === "en" ? "en" : "fr";
  const moduleContext = { userId, locale, timeZone } as const;

  // Avant la transaction (appels réseau permis), UNE action après l'autre : deux actions sur un
  // même nouveau livre retrouvent ainsi la même fiche au lieu d'en créer deux.
  const preparedModuleActions: {
    action: ModuleAction;
    tool: NonNullable<ReturnType<typeof moduleToolFor>>;
  }[] = [];
  for (const action of moduleActions) {
    const tool = moduleToolFor(action);
    if (!tool) continue;
    preparedModuleActions.push({
      action: tool.prepare ? await tool.prepare(moduleContext, action) : action,
      tool,
    });
  }

  const items = itemActions.map((action) => ({
    ...actionToItem(action, timeZone),
    userId,
    sourceDumpId: dump.id,
  }));

  try {
    await prisma.$transaction(async (tx) => {
      // Garde contre la double validation (double tap, deux onglets).
      const { count } = await tx.dump.updateMany({
        where: { id: dump.id, userId, status: "PENDING" },
        data: { status: "CONFIRMED" },
      });
      if (count !== 1) throw new Error("dump_not_pending");
      if (items.length > 0) await tx.item.createMany({ data: items });
      const executeContext = { ...moduleContext, dumpId: dump.id, now: new Date() };
      for (const { action, tool } of preparedModuleActions) {
        await tool.execute(tx, executeContext, action);
      }
      for (const action of accepted) await acceptSuggestion(tx, userId, action);
      if (dismissedIds.length > 0) {
        await tx.profileSuggestion.updateMany({
          where: { id: { in: dismissedIds }, userId },
          data: { status: "DISMISSED" },
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === "dump_not_pending") {
      return { ok: false, error: "not_found" };
    }
    throw error;
  }

  revalidatePath("/dumps");
  if (accepted.length > 0) revalidatePath("/profile");
  if (preparedModuleActions.length > 0) revalidatePath("/", "layout");
  return {
    ok: true,
    count: items.length + preparedModuleActions.length,
    profileUpdates: accepted.length,
  };
}

/** Suggestion gardée dans l'écran de validation : on applique la valeur (éventuellement corrigée). */
async function acceptSuggestion(
  tx: Prisma.TransactionClient,
  userId: string,
  action: SuggestionAction,
) {
  const { suggestionId, field, value } = action.args;
  if (!suggestionId) return;
  await applyProfileSuggestion(tx, userId, field, value);
  await tx.profileSuggestion.update({
    where: { id: suggestionId },
    data: { status: "ACCEPTED", proposedValue: value },
  });
}

export async function cancelDump(dumpId: unknown): Promise<CancelDumpResult> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: "unauthorized" };

  const parsed = dumpIdSchema.safeParse(dumpId);
  if (!parsed.success) return { ok: false, error: "not_found" };

  // Les suggestions de profil restent en attente : elles se gèrent depuis /profile.
  const { count } = await prisma.dump.updateMany({
    where: { id: parsed.data, userId, status: "PENDING" },
    data: { status: "CANCELLED" },
  });
  if (count !== 1) return { ok: false, error: "not_found" };

  revalidatePath("/dumps");
  return { ok: true };
}
