"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useOptimistic, useTransition } from "react";

import {
  ArrowRightIcon,
  CheckIcon,
  DumbbellIcon,
  HistoryIcon,
  ListIcon,
  RepeatIcon,
} from "@/components/ui/icons";
import { SECTION_ACTION } from "@/components/ui/section-header";
import { setTaskStatus } from "@/lib/actions/tasks";
import { toggleHabitCheck } from "@/modules/routines/actions";
import { HabitDropToggle } from "@/modules/routines/components/habit-drop-toggle";

import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import type { DayTask } from "@/lib/daily/tasks";
import { cn } from "@/lib/utils";
import { isModuleKey } from "@/modules/keys";
import { MODULES } from "@/modules/registry";
import { MODULE_TONE_CLASSES } from "@/modules/tone-classes";

type ProgramTask = DayTask & { day?: string };

/** Couleur de la goutte : celle du module de la tâche, sinon l'accent. */
function dropColor(module: string | null): string {
  return module && isModuleKey(module)
    ? MODULE_TONE_CLASSES[MODULES[module].tone].text
    : "text-accent";
}

/**
 * Programme du jour : heure, titre, et une goutte à droite. Un tap passe la tâche à « fait »
 * (la goutte se remplit) ; un second tap la remet à faire. Les tâches en retard suivent.
 */
/** Habitude prévue aujourd'hui (module Routines), affichée sous les tâches. */
export type ProgramHabit = {
  id: string;
  name: string;
  moment: "MORNING" | "AFTERNOON" | "EVENING" | null;
  done: boolean;
};

/** Séance de sport prévue aujourd'hui (module Sport) : un tap ouvre la séance. */
export type ProgramWorkout = {
  title: string;
  moment: "MORNING" | "AFTERNOON" | "EVENING" | null;
  durationMin: number;
  done: boolean;
};

/** Un bloc par catégorie (tâches, en retard, séance, habitudes). */
const BLOCK = "rounded-4xl border border-fg/10 px-5 py-3";

export function DayProgram({
  tasks,
  overdue,
  habits = [],
  workout = null,
}: {
  tasks: DayTask[];
  overdue: ProgramTask[];
  habits?: ProgramHabit[];
  workout?: ProgramWorkout | null;
}) {
  const tSport = useTranslations("sport");
  const t = useTranslations("daily.brief");
  const tRoutines = useTranslations("routines");
  const [, start] = useTransition();
  const [habitDone, setHabitDone] = useOptimistic(
    new Map(habits.map((habit) => [habit.id, habit.done])),
    (state, change: { id: string; done: boolean }) => new Map(state).set(change.id, change.done),
  );

  function toggleHabit(habit: ProgramHabit) {
    const next = !habitDone.get(habit.id);
    start(async () => {
      setHabitDone({ id: habit.id, done: next });
      await toggleHabitCheck({ habitId: habit.id, done: next });
    });
  }

  const [optimistic, setOptimistic] = useOptimistic(
    new Map([...tasks, ...overdue].map((task) => [task.id, task.status])),
    (state, change: { id: string; status: DayTask["status"] }) =>
      new Map(state).set(change.id, change.status),
  );

  function toggle(task: ProgramTask) {
    const status = optimistic.get(task.id) === "DONE" ? "TODO" : "DONE";
    start(async () => {
      setOptimistic({ id: task.id, status });
      await setTaskStatus({ id: task.id, status });
    });
  }

  const visible = tasks.filter((task) => task.status !== "SKIPPED");
  const done =
    visible.filter((task) => optimistic.get(task.id) === "DONE").length +
    habits.filter((habit) => habitDone.get(habit.id)).length;
  const total = visible.length + habits.length;

  return (
    // Une catégorie = un bloc ; les blocs sont reliés par un col liquide.
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-3 px-1 pb-2">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-xl font-semibold tracking-tight">{t("today")}</h2>
          {total > 0 ? (
            <span className="rounded-full bg-accent/12 px-2.5 py-0.5 text-xs font-semibold text-accent tabular-nums">
              {t("todayCount", { done, total })}
            </span>
          ) : null}
        </div>
        <Link href="/briefs" className={SECTION_ACTION}>
          {t("history")}
          <ArrowRightIcon />
        </Link>
      </div>

      <LinkedBlocks>
        {visible.length === 0 && overdue.length === 0 ? (
          // La pastille « Journée libre » est déjà dans le brief, en haut : ici, juste la phrase.
          <div className={cn(BLOCK, "py-4")}>
            <p className="text-sm text-muted">{t("freeDayHint")}</p>
          </div>
        ) : null}

        {visible.length > 0 ? (
          <ToneBlock level={3} tone="entity" icon={ListIcon} title={t("todo")}>
            <ul className="flex flex-col divide-y divide-border">
              {visible.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  done={optimistic.get(task.id) === "DONE"}
                  onToggle={() => toggle(task)}
                />
              ))}
            </ul>
          </ToneBlock>
        ) : null}

        {overdue.length > 0 ? (
          <ToneBlock level={3} tone="entity" icon={HistoryIcon} title={t("overdue")}>
            <ul className="flex flex-col divide-y divide-border">
              {overdue.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  done={optimistic.get(task.id) === "DONE"}
                  onToggle={() => toggle(task)}
                  overdue
                />
              ))}
            </ul>
          </ToneBlock>
        ) : null}

        {/* Séance du jour (module Sport) : un tap ouvre la vue séance. */}
        {workout ? (
          <ToneBlock level={3} tone="sport" icon={DumbbellIcon} title={tSport("today.label")}>
            <Link
              href={workout.done ? "/sport" : "/sport/session"}
              className="group flex items-center gap-3.5 py-2.5 outline-none focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="w-22 shrink-0 truncate rounded-full bg-module-sport/12 px-2 py-1 text-center text-xs font-semibold text-module-sport">
                {tRoutines(`momentsShort.${workout.moment ?? "ANYTIME"}`)}
              </span>
              <span
                className={cn(
                  "min-w-0 flex-1 truncate",
                  workout.done ? "text-muted line-through decoration-fg/30" : "text-fg",
                )}
              >
                {workout.title}
                <span className="ml-2 text-xs text-muted tabular-nums">
                  {tSport("today.minutes", { count: workout.durationMin })}
                </span>
              </span>
              <span
                aria-hidden
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-full border transition-colors motion-reduce:transition-none",
                  workout.done
                    ? "border-transparent bg-module-sport/15 text-module-sport"
                    : "border-border bg-fg/4 text-fg group-hover:border-module-sport/40",
                )}
              >
                {workout.done ? (
                  <CheckIcon className="size-4" />
                ) : (
                  <svg viewBox="0 0 24 24" className="ml-0.5 size-4 fill-current">
                    <path d="M8 5.5v13l11-6.5z" />
                  </svg>
                )}
              </span>
            </Link>
          </ToneBlock>
        ) : null}

        {/* Habitudes du jour (module Routines) : moment de la journée, goutte à cocher. */}
        {habits.length > 0 ? (
          <ToneBlock level={3} tone="routine" icon={RepeatIcon} title={t("habits")}>
            <ul className="flex flex-col divide-y divide-border">
              {habits.map((habit) => {
                const isDone = habitDone.get(habit.id) === true;
                return (
                  <li key={habit.id}>
                    <button
                      type="button"
                      aria-pressed={isDone}
                      aria-label={
                        isDone
                          ? tRoutines("markUndo", { name: habit.name })
                          : tRoutines("markDone", { name: habit.name })
                      }
                      onClick={() => toggleHabit(habit)}
                      className="group flex w-full items-center gap-3.5 py-2.5 text-left outline-none focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <span className="w-22 shrink-0 truncate rounded-full bg-module-routine/12 px-2 py-1 text-center text-xs font-semibold text-module-routine">
                        {tRoutines(`momentsShort.${habit.moment ?? "ANYTIME"}`)}
                      </span>
                      <span
                        className={cn(
                          "min-w-0 flex-1 truncate transition-colors duration-300 motion-reduce:transition-none",
                          isDone ? "text-muted line-through decoration-fg/30" : "text-fg",
                        )}
                      >
                        {habit.name}
                      </span>
                      <HabitDropToggle done={isDone} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </ToneBlock>
        ) : null}
      </LinkedBlocks>
    </div>
  );
}

function TaskRow({
  task,
  done,
  onToggle,
  overdue = false,
}: {
  task: ProgramTask;
  done: boolean;
  onToggle: () => void;
  overdue?: boolean;
}) {
  const t = useTranslations("daily.brief");
  const format = useFormatter();
  const when =
    overdue && task.day
      ? format.dateTime(new Date(`${task.day}T12:00:00`), { day: "2-digit", month: "2-digit" })
      : task.time;
  return (
    <li
      id={`task-${task.id}`}
      // Cible d'un lien du brief : la ligne s'éclaire, avec de l'air autour (jamais collée aux bords).
      className="group/row scroll-mt-28 py-1.5"
    >
      <button
        type="button"
        aria-pressed={done}
        aria-label={
          done ? t("markTodo", { title: task.title }) : t("markDone", { title: task.title })
        }
        onClick={onToggle}
        className="group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3.5 rounded-2xl px-3 py-2 text-left transition-colors outline-none group-target/row:bg-accent/10 focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
      >
        <span
          className={cn(
            "w-14 shrink-0 rounded-full py-1 text-center font-display text-sm font-semibold tabular-nums",
            when ? "bg-fg/6 text-soft" : "text-muted",
          )}
        >
          {when ?? "—"}
        </span>
        <span
          className={cn(
            "min-w-0 flex-1 truncate transition-colors duration-300 motion-reduce:transition-none",
            done ? "text-muted line-through decoration-fg/30" : "text-fg",
          )}
        >
          {task.title}
        </span>
        {/* Case à cocher en goutte : un rond qui réagit au survol, la goutte se remplit au tap
            et une coche apparaît. Au survol, la goutte se remplit à moitié (aperçu). */}
        <span
          aria-hidden
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-full border transition-[background-color,border-color,scale] duration-200 group-active:scale-90 motion-reduce:transition-none",
            dropColor(task.module),
            done
              ? "border-transparent bg-current/12"
              : "border-border bg-fg/4 group-hover:border-current/40 group-hover:bg-current/8",
          )}
        >
          <span className="relative grid size-5 rotate-45 place-items-center rounded-drop border-2 border-current">
            <span
              className={cn(
                "absolute inset-0 origin-center rounded-[inherit] bg-current transition-transform duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none",
                done ? "scale-100" : "scale-0 group-hover:scale-50",
              )}
            />
            <CheckIcon
              className={cn(
                "relative size-3 -rotate-45 text-bg transition-opacity duration-200 motion-reduce:transition-none",
                done ? "opacity-100" : "opacity-0",
              )}
            />
          </span>
        </span>
      </button>
    </li>
  );
}
