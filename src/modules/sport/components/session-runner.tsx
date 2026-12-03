"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, useTransition } from "react";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CloseIcon } from "@/components/ui/icons";
import { StatTile } from "@/components/ui/info-group";
import { LiquidTube } from "@/components/ui/liquid-tube";
import { cn } from "@/lib/utils";

import { saveWorkoutAction, type SaveWorkoutResult } from "../actions";
import type { TodaySession } from "../service";

type SetState = {
  done: boolean;
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
};

/** Heure courante (appelée seulement dans les gestionnaires d'événements et les minuteurs). */
const clockNow = () => Date.now();

const ROUND =
  "grid place-items-center rounded-full border border-border bg-surface text-fg transition-[scale,background-color] duration-150 outline-none active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none";

/**
 * Séance en cours : un exercice à la fois, gros boutons de séries (un tap = série faite, puis
 * minuteur de repos), réglage du poids ou des répétitions réellement faits, et récapitulatif.
 */
export function SessionRunner({ session }: { session: TodaySession }) {
  const t = useTranslations("sport.session");
  const tUnit = useTranslations("sport.progress.unit");
  const [startedAt] = useState(clockNow);
  const [index, setIndex] = useState(0);
  const [sets, setSets] = useState<SetState[][]>(() =>
    session.exercises.map((e) =>
      Array.from({ length: e.sets }, () => ({
        done: false,
        reps: e.reps,
        weightKg: e.weightKg,
        durationSec: e.durationSec,
      })),
    ),
  );
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [now, setNow] = useState(clockNow);
  const [recap, setRecap] = useState<
    (Extract<SaveWorkoutResult, { ok: true }> & { durationMin: number }) | null
  >(null);
  const [error, setError] = useState(false);
  const [saving, start] = useTransition();

  // Minuteur de repos.
  useEffect(() => {
    if (restUntil === null) return;
    const timer = window.setInterval(() => {
      const current = clockNow();
      setNow(current);
      if (current >= restUntil) setRestUntil(null);
    }, 250);
    return () => window.clearInterval(timer);
  }, [restUntil]);

  const exercise = session.exercises[index];
  const current = sets[index];
  const total = sets.flat().length;
  const doneCount = sets.flat().filter((s) => s.done).length;
  const nextSet = current.findIndex((s) => !s.done);
  const editing = current[nextSet === -1 ? current.length - 1 : nextSet];

  function update(setIndex: number, patch: Partial<SetState>) {
    setSets((all) =>
      all.map((list, i) =>
        i === index ? list.map((s, j) => (j === setIndex ? { ...s, ...patch } : s)) : list,
      ),
    );
  }

  function toggleSet(setIndex: number) {
    const wasDone = current[setIndex].done;
    update(setIndex, { done: !wasDone });
    if (!wasDone && exercise.restSec > 0) {
      const time = clockNow();
      setNow(time);
      setRestUntil(time + exercise.restSec * 1000);
    }
  }

  // Ajuste la valeur de la prochaine série (et des suivantes).
  function adjust(field: "reps" | "weightKg" | "durationSec", delta: number) {
    const from = nextSet === -1 ? current.length - 1 : nextSet;
    setSets((all) =>
      all.map((list, i) =>
        i === index
          ? list.map((s, j) =>
              j >= from
                ? { ...s, [field]: Math.max(0, Math.round(((s[field] ?? 0) + delta) * 2) / 2) }
                : s,
            )
          : list,
      ),
    );
  }

  function finish() {
    setError(false);
    const durationMin = Math.max(1, Math.round((clockNow() - startedAt) / 60000));
    start(async () => {
      const result = await saveWorkoutAction({
        planSessionId: session.id,
        title: session.title,
        durationMin,
        light: session.light,
        sets: session.exercises.flatMap((e, i) =>
          sets[i]
            .filter((s) => s.done)
            .map((s) => ({
              name: e.name,
              reps: s.reps,
              weightKg: s.weightKg,
              durationSec: s.durationSec,
            })),
        ),
      });
      if (result.ok) setRecap({ ...result, durationMin });
      else setError(true);
    });
  }

  const target = useMemo(() => {
    const parts = [
      exercise.reps !== null
        ? `${exercise.sets} × ${exercise.reps}`
        : `${exercise.sets} × ${exercise.durationSec ?? 0} s`,
      exercise.weightKg ? `${exercise.weightKg} kg` : null,
    ];
    return parts.filter(Boolean).join(" · ");
  }, [exercise]);

  if (recap) {
    return (
      <div className="flex flex-1 animate-rise flex-col items-center gap-8 pt-10 text-center motion-reduce:animate-none">
        <FluidEntity size="lg" listening lively />
        <h1 className="font-display text-3xl font-semibold tracking-tight">{t("recapTitle")}</h1>
        <div className="grid w-full grid-cols-2 gap-3">
          <StatTile value={`${recap.durationMin} min`} label={t("recapDuration")} />
          <StatTile value={recap.setsDone} label={t("recapSets")} />
        </div>
        <div className="flex w-full flex-col gap-2 text-left">
          {recap.records.length > 0 ? (
            recap.records.map((record) => (
              <p
                key={record.exerciseKey}
                className="animate-pop rounded-2xl border border-module-sport/30 bg-module-sport/10 px-4 py-3 font-medium motion-reduce:animate-none"
              >
                {t("recapRecord", {
                  name: record.exerciseName,
                  value: tUnit(
                    record.kind === "weight" ? "kg" : record.kind === "duration" ? "s" : "reps",
                    {
                      value: record.value,
                    },
                  ),
                })}
              </p>
            ))
          ) : (
            <p className="text-soft">{t("recapNone")}</p>
          )}
          {recap.progressed.length > 0 ? (
            <p className="text-sm text-muted">
              {t("recapProgressed")} : {recap.progressed.join(", ")}
            </p>
          ) : null}
        </div>
        <Link
          href="/sport"
          className="mt-auto flex h-14 w-full items-center justify-center rounded-full bg-accent font-display text-lg font-semibold text-on-accent inset-shadow-button"
        >
          {t("back")}
        </Link>
      </div>
    );
  }

  const resting = restUntil !== null;
  const restLeft = resting ? Math.max(0, Math.ceil((restUntil - now) / 1000)) : 0;

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* En-tête : quitter, progression de la séance. */}
      <div className="flex items-center gap-4">
        <Link href="/sport" aria-label={t("close")} className={cn(ROUND, "size-11 shrink-0")}>
          <CloseIcon className="size-5" />
        </Link>
        <LiquidTube
          percent={(doneCount / Math.max(1, total)) * 100}
          tone="sport"
          label={t("of", { current: index + 1, total: session.exercises.length })}
          bounceKey={doneCount}
        />
      </div>

      <div
        key={index}
        className="flex animate-slide-next flex-col gap-2 motion-reduce:animate-none"
      >
        <p className="text-xs font-semibold tracking-[0.2em] text-module-sport uppercase">
          {t("of", { current: index + 1, total: session.exercises.length })}
        </p>
        <h1 className="font-display text-[2rem] leading-tight font-semibold tracking-tight">
          {exercise.name}
        </h1>
        <p className="font-display text-xl font-semibold text-soft tabular-nums">{target}</p>
        {exercise.description ? <p className="text-sm text-muted">{exercise.description}</p> : null}
      </div>

      {/* Séries : un gros bouton par série, la goutte se remplit. */}
      <ul className="flex flex-wrap gap-3">
        {current.map((set, i) => (
          <li key={i}>
            <button
              type="button"
              aria-pressed={set.done}
              aria-label={set.done ? t("setDone", { index: i + 1 }) : t("set", { index: i + 1 })}
              onClick={() => toggleSet(i)}
              className={cn(
                "relative grid size-18 place-items-center font-display text-xl font-semibold transition-[scale] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-90 motion-reduce:transition-none",
                set.done ? "text-on-accent" : "text-fg",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "absolute inset-0 rounded-blob transition-colors duration-200 motion-reduce:transition-none",
                  set.done
                    ? "animate-blob bg-module-sport inset-shadow-button motion-reduce:animate-none"
                    : "border-2 border-module-sport/40 bg-surface",
                )}
              />
              <span className="relative">
                {set.done ? <CheckIcon className="size-7" /> : i + 1}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {/* Réglage de la prochaine série : ce qui est réellement fait. */}
      <div className="grid grid-cols-2 gap-3">
        {(exercise.reps !== null
          ? ([
              "reps",
              ...(exercise.weightKg !== null || exercise.kind === "strength"
                ? (["weightKg"] as const)
                : []),
            ] as const)
          : (["durationSec"] as const)
        ).map((field) => (
          <div
            key={field}
            className="flex flex-col gap-2 rounded-3xl bg-surface p-3 inset-shadow-glass"
          >
            <span className="text-center text-xs text-muted">
              {t(field === "reps" ? "reps" : field === "weightKg" ? "weight" : "duration")}
            </span>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label={t("less")}
                onClick={() =>
                  adjust(field, field === "weightKg" ? -2.5 : field === "durationSec" ? -5 : -1)
                }
                className={cn(ROUND, "size-11 text-xl")}
              >
                −
              </button>
              <span className="font-display text-2xl font-semibold tabular-nums">
                {editing?.[field] ?? 0}
              </span>
              <button
                type="button"
                aria-label={t("more")}
                onClick={() =>
                  adjust(field, field === "weightKg" ? 2.5 : field === "durationSec" ? 5 : 1)
                }
                className={cn(ROUND, "size-11 text-xl")}
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      {error ? (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
          {t("error")}
        </p>
      ) : null}

      <div className="mt-auto flex items-center gap-3">
        <button
          type="button"
          aria-label={t("previous")}
          disabled={index === 0}
          onClick={() => setIndex(index - 1)}
          className={cn(ROUND, "size-14 shrink-0 disabled:opacity-30")}
        >
          <ArrowLeftIcon className="size-6" />
        </button>
        {index < session.exercises.length - 1 ? (
          <button
            type="button"
            onClick={() => setIndex(index + 1)}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full border border-border bg-surface font-display text-lg font-semibold transition-[scale] active:scale-[0.98]"
          >
            {t("next")}
            <ArrowRightIcon className="size-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={finish}
            disabled={saving || doneCount === 0}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-accent font-display text-lg font-semibold text-on-accent inset-shadow-button transition-[scale] active:scale-[0.98] disabled:opacity-50"
          >
            {saving ? t("saving") : t("finish")}
          </button>
        )}
      </div>

      {/* Repos : grand compte à rebours, le liquide se vide. */}
      {resting ? (
        <div
          role="timer"
          aria-live="polite"
          className="fixed inset-0 z-40 flex animate-fade-in flex-col items-center justify-center gap-8 bg-bg/92 px-8 backdrop-blur-xl motion-reduce:animate-none"
        >
          <FluidEntity size="lg" listening lively />
          <p className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">{t("rest")}</p>
          <p className="font-display text-7xl font-semibold tabular-nums">
            {t("restLeft", { seconds: restLeft })}
          </p>
          <div className="w-full max-w-xs">
            <LiquidTube
              percent={(restLeft / Math.max(1, exercise.restSec)) * 100}
              tone="sport"
              label={t("rest")}
              bounceKey={restLeft}
            />
          </div>
          <button
            type="button"
            onClick={() => setRestUntil(null)}
            className="flex h-14 items-center rounded-full border border-border bg-surface px-8 font-display text-lg font-semibold"
          >
            {t("skipRest")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
