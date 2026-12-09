"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useOptimistic, useTransition, type SVGProps } from "react";

import { useCapture } from "@/components/dump/capture-provider";
import { DumbbellIcon, ListIcon, PlusIcon, RepeatIcon } from "@/components/ui/icons";
import { setTaskStatus } from "@/lib/actions/tasks";
import { toggleHabitCheck } from "@/modules/routines/actions";

import type { BubbleTone } from "@/components/home/module-icon-3d";
import { BlobAction, BlobCheck } from "@/components/ui/blob-check";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import type { DayTask } from "@/lib/daily/tasks";
import { cn } from "@/lib/utils";
import { isModuleKey } from "@/modules/keys";
import { MODULES } from "@/modules/registry";

type ProgramTask = DayTask & { day?: string };

/** Couleur du blob à cocher : celle du module de la tâche, sinon la matière de l'entité. */
function blobTone(module: string | null): BubbleTone {
  return module && isModuleKey(module) ? MODULES[module].tone : "entity";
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
  const capture = useCapture();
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

  // « Aujourd'hui » n'apprend rien ici : seul un vrai moment (matin, aprèm, soir) s'affiche.
  const momentLabel = (moment: ProgramHabit["moment"]) =>
    moment ? tRoutines(`momentsShort.${moment}`) : null;
  const habitsDone = habits.filter((habit) => habitDone.get(habit.id)).length;

  const visible = tasks.filter((task) => task.status !== "SKIPPED");
  const done = visible.filter((task) => optimistic.get(task.id) === "DONE").length + habitsDone;
  const total = visible.length + habits.length;

  return (
    // Une catégorie = un bloc ; les blocs sont reliés par un col liquide.
    <div className="flex flex-col">
      <div className="flex items-center px-1 pb-2">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-xl font-semibold tracking-tight">{t("today")}</h2>
          {visible.length > 0 ? (
            <span className="rounded-full bg-accent/12 px-2.5 py-0.5 text-xs font-semibold text-accent tabular-nums">
              {t("todayCount", { done, total })}
            </span>
          ) : null}
        </div>
      </div>

      <LinkedBlocks>
        {visible.length === 0 && overdue.length === 0 ? (
          // La pastille « Journée libre » est déjà dans le brief, en haut : ici, juste la phrase.
          // Un tap ouvre le dump : on dit ce qu'on prévoit, FLUID range.
          <button
            type="button"
            onClick={() => capture?.openCapture()}
            className={cn(
              BLOCK,
              "group flex w-full items-center justify-between gap-3 py-4 text-left transition-[border-color,scale] duration-200 outline-none hover:border-fg/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99] motion-reduce:transition-none",
            )}
          >
            <span className="text-sm text-muted transition-colors group-hover:text-soft">
              {t("freeDayHint")}
            </span>
            <BlobAction tone="entity" icon={PlusIcon} className="-my-2 -mr-2" />
          </button>
        ) : null}

        {/* Une seule liste : le retard d'abord (date en pastille), puis les tâches du jour. */}
        {visible.length + overdue.length > 0 ? (
          <ToneBlock level={3} tone="entity" icon={ListIcon} title={t("todo")}>
            <ul className="flex flex-col pb-1">
              {overdue.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  done={optimistic.get(task.id) === "DONE"}
                  onToggle={() => toggle(task)}
                  overdue
                />
              ))}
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

        {/* Séance du jour (module Sport) : un tap ouvre la vue séance. */}
        {workout ? (
          <ToneBlock level={3} tone="sport" icon={DumbbellIcon} title={tSport("today.label")}>
            <Link
              href={workout.done ? "/sport" : "/sport/session"}
              aria-label={workout.done ? undefined : tSport("today.start")}
              className="group flex items-center gap-3 py-2 outline-none focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ItemText
                title={workout.title}
                detail={[
                  momentLabel(workout.moment),
                  tSport("today.minutes", { count: workout.durationMin }),
                ]}
                done={workout.done}
              />
              {workout.done ? (
                <BlobCheck tone="sport" done />
              ) : (
                <BlobAction tone="sport" icon={PlayIcon} />
              )}
            </Link>
          </ToneBlock>
        ) : null}

        {/* Habitudes du jour (module Routines) : moment en petit, blob à cocher. */}
        {habits.length > 0 ? (
          <ToneBlock
            level={3}
            tone="routine"
            icon={RepeatIcon}
            title={t("habits")}
            aside={
              <span className="text-sm text-muted tabular-nums">
                {t("todayCount", { done: habitsDone, total: habits.length })}
              </span>
            }
          >
            <ul className="flex flex-col pb-1">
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
                      className="group flex w-full items-center gap-3 py-1 text-left outline-none focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <ItemText
                        title={habit.name}
                        detail={[momentLabel(habit.moment)]}
                        done={isDone}
                      />
                      <BlobCheck tone="routine" done={isDone} />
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

/** Titre (2 lignes max), puis les détails en petit gris dessous (moment, durée). */
function ItemText({
  title,
  detail,
  done,
}: {
  title: string;
  detail: (string | null)[];
  done: boolean;
}) {
  const line = detail.filter(Boolean).join(" · ");
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span
        className={cn(
          "line-clamp-2 leading-snug transition-colors duration-300 motion-reduce:transition-none",
          done ? "text-muted line-through decoration-fg/30" : "text-fg",
        )}
      >
        {title}
      </span>
      {line ? <span className="text-xs text-muted">{line}</span> : null}
    </span>
  );
}

function PlayIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M9 5.5v13l11-6.5z" />
    </svg>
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
      className="group/row scroll-mt-28"
    >
      <button
        type="button"
        aria-pressed={done}
        aria-label={[
          done ? t("markTodo", { title: task.title }) : t("markDone", { title: task.title }),
          overdue ? t("overdue") : null,
        ]
          .filter(Boolean)
          .join(" · ")}
        onClick={onToggle}
        className="group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3.5 rounded-2xl px-3 py-1 text-left transition-colors outline-none group-target/row:bg-accent/10 focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
      >
        <span
          className={cn(
            "w-14 shrink-0 rounded-full py-1 text-center font-display text-sm font-semibold tabular-nums",
            overdue ? "bg-accent/12 text-accent" : when ? "bg-fg/6 text-soft" : "text-muted",
          )}
        >
          {when ?? "—"}
        </span>
        <span
          className={cn(
            "line-clamp-2 min-w-0 flex-1 leading-snug transition-colors duration-300 motion-reduce:transition-none",
            done ? "text-muted line-through decoration-fg/30" : "text-fg",
          )}
        >
          {task.title}
        </span>
        <BlobCheck tone={blobTone(task.module)} done={done} />
      </button>
    </li>
  );
}
