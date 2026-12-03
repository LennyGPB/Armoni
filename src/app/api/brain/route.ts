import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { recordAiCall } from "@/lib/ai/calls";
import { getUserContext } from "@/lib/ai/context";
import { classifyAiError } from "@/lib/ai/errors";
import { auth } from "@/lib/auth";
import { loadBrainDataset } from "@/lib/brain/dataset.server";
import { runBrain } from "@/lib/brain/run";
import { BRAIN_DAILY_LIMIT, conversationTitle, questionsToday } from "@/lib/brain/service";
import { getUserClock } from "@/lib/daily/clock";
import { localInstant } from "@/lib/daily/day";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;

const bodySchema = z.object({
  conversationId: z.string().min(1).max(40).nullable(),
  question: z.string().trim().min(1).max(1000),
});

export type BrainStreamEvent =
  | { type: "meta"; conversationId: string }
  | { type: "status"; tool: string }
  | { type: "text"; text: string }
  | { type: "reset" }
  | {
      type: "done";
      message: {
        id: string;
        content: string;
        sources: unknown[];
        actions: { instruction: string }[];
      };
    }
  | { type: "error"; code: string };

const toJson = (value: unknown) => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;

/**
 * « Demande à ton cerveau » : une question → une réponse en flux (NDJSON), calculée sur les
 * données de l'utilisateur. La question est enregistrée avant l'appel IA (jamais perdue).
 */
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { question } = parsed.data;

  const clock = await getUserClock(userId);
  if ((await questionsToday(clock)) >= BRAIN_DAILY_LIMIT)
    return Response.json({ error: "quota" }, { status: 429 });

  const conversation = parsed.data.conversationId
    ? await prisma.brainConversation.findFirst({
        where: { id: parsed.data.conversationId, userId },
        select: { id: true },
      })
    : await prisma.brainConversation.create({
        data: { userId, title: conversationTitle(question) },
        select: { id: true },
      });
  if (!conversation) return Response.json({ error: "not_found" }, { status: 404 });

  const history = await prisma.brainMessage.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "asc" },
    select: { role: true, content: true },
  });
  await prisma.brainMessage.create({
    data: { conversationId: conversation.id, role: "user", content: question },
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: BrainStreamEvent) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      send({ type: "meta", conversationId: conversation.id });
      try {
        const [ds, context] = await Promise.all([
          loadBrainDataset(clock),
          getUserContext(userId, { timeZone: clock.timeZone }),
        ]);
        const weekday = new Intl.DateTimeFormat(clock.locale, {
          weekday: "long",
          timeZone: clock.timeZone,
        }).format(localInstant(clock.today, "12:00", clock.timeZone));
        const answer = await runBrain({
          ds,
          tone: context.tone,
          profileText: context.profileText,
          weekday,
          history: history.map((m) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.content,
          })),
          question,
          emit: send,
          abortSignal: request.signal,
        });
        if (answer.unknownNumbers.length > 0)
          console.warn("[brain] nombres absents des outils", answer.unknownNumbers);
        const aiCallId = await recordAiCall({ userId, kind: "BRAIN", usage: answer.usage });
        const message = await prisma.brainMessage.create({
          data: {
            conversationId: conversation.id,
            role: "assistant",
            content: answer.text,
            sources: toJson(answer.sources),
            actions: toJson(answer.actions),
            aiCallId,
          },
          select: { id: true },
        });
        await prisma.brainConversation.update({
          where: { id: conversation.id },
          data: { updatedAt: new Date() },
        });
        send({
          type: "done",
          message: {
            id: message.id,
            content: answer.text,
            sources: answer.sources,
            actions: answer.actions,
          },
        });
      } catch (error) {
        const aiError = classifyAiError(error);
        console.error("[brain] échec", { code: aiError.code, error });
        await recordAiCall({ userId, kind: "BRAIN", error: aiError }).catch(() => null);
        send({ type: "error", code: aiError.code });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
