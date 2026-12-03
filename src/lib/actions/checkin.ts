"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { HABIT_OUTCOMES, MOODS, READING_ANSWERS, TASK_OUTCOMES } from "@/lib/daily/checkin";
import { getUserClock } from "@/lib/daily/clock";
import { dayToDbDate } from "@/lib/daily/day";
import { postponedDate } from "@/lib/daily/tasks";
import { prisma } from "@/lib/prisma";
import { logReadingSession } from "@/modules/reading/dump/execute";
import { checkHabitOn } from "@/modules/routines/service";
import { saveWorkout } from "@/modules/sport/service";
import { getActiveMealPlan, saveMeals } from "@/modules/food/service";

export type CheckinActionResult =
  { ok: true; checkinId: string } | { ok: false; error: "unauthorized" | "invalid" };

const checkinSchema = z.object({
  /** Clé de puce, ou un mot libre. */
  mood: z.union([z.enum(MOODS), z.string().trim().min(1).max(40)]),
  energy: z.number().int().min(1).max(5).nullable(),
  reading: z
    .object({
      bookId: z.string().min(1).max(64),
      answer: z.enum(READING_ANSWERS),
      pages: z.number().int().positive().max(2000).nullable(),
    })
    .nullable(),
  tasks: z
    .array(z.object({ id: z.string().min(1).max(64), outcome: z.enum(TASK_OUTCOMES) }))
    .max(50),
  habits: z
    .array(z.object({ id: z.string().min(1).max(64), outcome: z.enum(HABIT_OUTCOMES) }))
    .max(50)
    .default([]),
  /** « Tu as cuisiné le repas prévu ? » : cuisiné, autre chose, dehors. */
  meal: z
    .object({ mealId: z.string().min(1).max(40), status: z.enum(["COOKED", "OTHER", "OUT"]) })
    .nullable()
    .default(null),
  /** « Séance faite ? » : oui → la séance prévue est enregistrée. */
  workout: z
    .object({ sessionId: z.string().min(1).max(40), title: z.string().max(120), done: z.boolean() })
    .nullable()
    .default(null),
});

const taskDataSchema = z.object({ time: z.string().nullish() }).catch({});

/**
 * Enregistre le check-in du soir (un par jour local ; refaire le check-in le remplace) :
 * session de lecture, tâches faites / reportées / abandonnées. Le texte libre « Autre chose ? »
 * part ensuite dans le dump, côté client, puis est relié par `linkCheckinDump`.
 */
export async function completeCheckin(input: unknown): Promise<CheckinActionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "unauthorized" };
  const parsed = checkinSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { mood, energy, reading, tasks, habits, workout, meal } = parsed.data;
  if (meal) {
    const plan = await getActiveMealPlan(userId);
    if (plan?.meals.some((m) => m.id === meal.mealId))
      await saveMeals(
        plan.id,
        plan.meals.map((m) => (m.id === meal.mealId ? { ...m, status: meal.status } : m)),
      );
  }
  const clock = await getUserClock(userId);
  const now = new Date();

  const [book, ownedTasks] = await Promise.all([
    reading && reading.answer !== "no"
      ? prisma.userBook.findUnique({
          where: { userId_bookId: { userId, bookId: reading.bookId } },
          select: { book: { select: { id: true, title: true } } },
        })
      : null,
    prisma.item.findMany({
      where: { id: { in: tasks.map((task) => task.id) }, userId, type: "TASK" },
      select: { id: true, data: true },
    }),
  ]);
  const owned = new Map(ownedTasks.map((task) => [task.id, task]));
  const outcomes = tasks.filter((task) => owned.has(task.id));
  const postponed = outcomes.filter((task) => task.outcome === "postpone").map((task) => task.id);

  const checkin = await prisma.$transaction(async (tx) => {
    if (reading && book) {
      await logReadingSession(
        tx,
        { userId, locale: clock.locale, timeZone: clock.timeZone, dumpId: null, now },
        {
          bookId: book.book.id,
          title: book.book.title,
          pages: reading.answer === "no" ? null : reading.pages,
          date: clock.today,
        },
      );
    }
    for (const task of outcomes) {
      if (task.outcome === "postpone") {
        const time = taskDataSchema.parse(owned.get(task.id)?.data).time ?? null;
        await tx.item.update({
          where: { id: task.id },
          data: {
            date: postponedDate(time, clock.today, clock.timeZone),
            taskStatus: "TODO",
            completedAt: null,
          },
        });
      } else {
        await tx.item.update({
          where: { id: task.id },
          data: {
            taskStatus: task.outcome === "done" ? "DONE" : "SKIPPED",
            completedAt: task.outcome === "done" ? now : null,
          },
        });
      }
    }
    // Habitudes faites (« pas aujourd'hui » : rien à enregistrer, le joker s'en chargera).
    for (const habit of habits)
      if (habit.outcome === "done")
        await checkHabitOn(userId, habit.id, clock.today, "CHECKIN", tx);
    if (workout?.done) {
      await saveWorkout(
        userId,
        {
          date: clock.today,
          title: workout.title,
          planSessionId: workout.sessionId,
          durationMin: null,
          distanceKm: null,
          light: false,
          notes: null,
          source: "CHECKIN",
          sets: [],
        },
        tx,
      );
    }
    const answers = { reading, tasks: outcomes, postponed, habits, workout, meal };
    return tx.checkin.upsert({
      where: { userId_date: { userId, date: dayToDbDate(clock.today) } },
      create: { userId, date: dayToDbDate(clock.today), mood, energy, answers },
      update: { mood, energy, answers, completedAt: now },
      select: { id: true },
    });
  });

  revalidatePath("/");
  revalidatePath("/briefs");
  revalidatePath("/routines");
  revalidatePath("/sport");
  revalidatePath("/food");
  return { ok: true, checkinId: checkin.id };
}

/** Le texte libre du check-in a été envoyé dans le dump : on garde le lien. */
export async function linkCheckinDump(input: unknown): Promise<{ ok: boolean }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false };
  const parsed = z
    .object({ checkinId: z.string().min(1).max(64), dumpId: z.string().min(1).max(64) })
    .safeParse(input);
  if (!parsed.success) return { ok: false };
  const dump = await prisma.dump.findFirst({
    where: { id: parsed.data.dumpId, userId },
    select: { id: true },
  });
  if (!dump) return { ok: false };
  const { count } = await prisma.checkin.updateMany({
    where: { id: parsed.data.checkinId, userId },
    data: { dumpId: dump.id },
  });
  return { ok: count === 1 };
}
