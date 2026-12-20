import "server-only";

import { prisma } from "@/lib/prisma";

import { buildCheckinSteps, type CheckinStep } from "./checkin";
import type { UserClock } from "./clock";
import { dayToDbDate } from "./day";
import { getHabitViews } from "@/modules/routines/service";
import { getWeek } from "@/modules/sport/service";
import { getFoodOverview } from "@/modules/food/service";

import { knownModules } from "@/modules/keys";
import { getDayTasks } from "./tasks.server";

export type CheckinData = { done: boolean; steps: CheckinStep[] };

/** Check-in du soir du jour local : déjà fait ? sinon ses étapes. */
export async function getCheckinData(clock: UserClock): Promise<CheckinData> {
  const { userId, today, timeZone } = clock;
  const [existing, modules, current, tasks] = await Promise.all([
    prisma.checkin.findUnique({
      where: { userId_date: { userId, date: dayToDbDate(today) } },
      select: { id: true },
    }),
    prisma.userModule.findMany({ where: { userId, enabled: true }, select: { key: true } }),
    prisma.userBook.findFirst({
      where: { userId, status: "READING" },
      orderBy: { updatedAt: "desc" },
      select: { book: { select: { id: true, title: true } } },
    }),
    getDayTasks(userId, today, timeZone),
  ]);
  const routines = modules.some((module) => module.key === "ROUTINES");
  const sport = modules.some((module) => module.key === "SPORT");
  const sportToday = sport ? (await getWeek(userId, today)).week.today : null;
  const food = modules.some((module) => module.key === "FOOD");
  const tonight = food ? (await getFoodOverview(clock)).tonight : null;
  const habits = routines
    ? (await getHabitViews(userId, today, timeZone, { calendarDays: 1 })).filter(
        (habit) => habit.dueToday && !habit.doneToday,
      )
    : [];
  return {
    done: existing !== null,
    steps: buildCheckinSteps({
      modules: knownModules(modules).map((module) => module.key),
      currentBook: current?.book ?? null,
      todoTasks: tasks
        .filter((task) => task.status === "TODO")
        .map(({ id, title, time }) => ({ id, title, time })),
      pendingHabits: habits.map(({ id, name }) => ({ id, name })),
      pendingMeal:
        tonight && tonight.status === "PLANNED"
          ? { id: tonight.id, title: tonight.recipe.title }
          : null,
      pendingWorkout: sportToday
        ? { id: sportToday.session.id, title: sportToday.session.title }
        : null,
    }),
  };
}
