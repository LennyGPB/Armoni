"use client";

import { useTranslations } from "next-intl";
import { useOptimistic, useTransition } from "react";

import { LiquidTube } from "@/components/ui/liquid-tube";
import { cn } from "@/lib/utils";

import { toggleHabitCheck } from "../actions";
import { HABIT_MOMENTS, type HabitMomentKey } from "../types";
import { HabitDropToggle } from "./habit-drop-toggle";

export type TodayHabit = {
  id: string;
  name: string;
  moment: HabitMomentKey | null;
  targetMinutes: number | null;
  doneToday: boolean;
  streak: { current: number; unit: "days" | "weeks" };
};

const GROUPS = [...HABIT_MOMENTS, "ANYTIME"] as const;

/**
 * « Aujourd'hui » : jauge liquide X sur Y, puis les habitudes prévues regroupées par moment.
 * Un tap remplit la goutte (et un second annule la coche) ; la série s'affiche une fois fait.
 */
export function TodayHabits({ habits }: { habits: TodayHabit[] }) {
  const t = useTranslations("routines");
  const [, start] = useTransition();
  const [done, setDone] = useOptimistic(
    new Map(habits.map((habit) => [habit.id, habit.doneToday])),
    (state, change: { id: string; done: boolean }) => new Map(state).set(change.id, change.done),
  );

  function toggle(habit: TodayHabit) {
    const next = !done.get(habit.id);
    start(async () => {
      setDone({ id: habit.id, done: next });
      await toggleHabitCheck({ habitId: habit.id, done: next });
    });
  }

  const doneCount = habits.filter((habit) => done.get(habit.id)).length;

  return (
    <section
      aria-labelledby="routines-today"
      className="flex flex-col gap-5 rounded-4xl bg-surface p-6 inset-shadow-glass"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="routines-today" className="font-display text-xl font-semibold tracking-tight">
          {t("today")}
        </h2>
        {habits.length > 0 ? (
          <span className="font-display text-lg font-semibold text-module-routine tabular-nums">
            {t("todayCount", { done: doneCount, total: habits.length })}
          </span>
        ) : null}
      </div>

      {habits.length === 0 ? (
        <p className="text-sm text-soft">{t("restDay")}</p>
      ) : (
        <>
          <LiquidTube
            percent={(doneCount / habits.length) * 100}
            tone="routine"
            label={t("todayLabel")}
            valueText={t("todayCount", { done: doneCount, total: habits.length })}
            bounceKey={doneCount}
          />
          <div className="flex flex-col gap-4">
            {GROUPS.map((group) => {
              const items = habits.filter((habit) => (habit.moment ?? "ANYTIME") === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="flex flex-col gap-1">
                  <h3 className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">
                    {t(`moments.${group}`)}
                  </h3>
                  <ul className="flex flex-col divide-y divide-border">
                    {items.map((habit) => {
                      const isDone = done.get(habit.id) === true;
                      return (
                        <li key={habit.id}>
                          <button
                            type="button"
                            aria-pressed={isDone}
                            aria-label={
                              isDone
                                ? t("markUndo", { name: habit.name })
                                : t("markDone", { name: habit.name })
                            }
                            onClick={() => toggle(habit)}
                            className="group flex w-full items-center gap-3.5 py-2.5 text-left outline-none focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                          >
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span
                                className={cn(
                                  "truncate transition-colors duration-300 motion-reduce:transition-none",
                                  isDone ? "text-muted line-through decoration-fg/30" : "text-fg",
                                )}
                              >
                                {habit.name}
                              </span>
                              {habit.targetMinutes ? (
                                <span className="text-xs text-muted">
                                  {t("minutes", { count: habit.targetMinutes })}
                                </span>
                              ) : null}
                            </span>
                            {/* Série, affichée une fois l'habitude faite. */}
                            {isDone ? (
                              <span className="animate-pop rounded-full bg-module-routine/12 px-2.5 py-0.5 text-xs font-semibold text-module-routine tabular-nums motion-reduce:animate-none">
                                {t(
                                  habit.streak.unit === "weeks"
                                    ? "streakShortWeeks"
                                    : "streakShortDays",
                                  {
                                    count: Math.max(
                                      1,
                                      habit.streak.current + (habit.doneToday ? 0 : 1),
                                    ),
                                  },
                                )}
                              </span>
                            ) : null}
                            <HabitDropToggle done={isDone} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
