"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";

import { useCapture } from "@/components/dump/capture-provider";
import { BareInput } from "@/components/ui/bare-input";
import { BareTextarea } from "@/components/ui/bare-textarea";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/icons";
import { LiquidTube } from "@/components/ui/liquid-tube";
import { Sheet } from "@/components/ui/sheet";
import { completeCheckin, linkCheckinDump } from "@/lib/actions/checkin";
import {
  HABIT_OUTCOMES,
  MOODS,
  READING_ANSWERS,
  TASK_OUTCOMES,
  type CheckinStep,
  type HabitOutcome,
  type ReadingAnswer,
  type TaskOutcome,
} from "@/lib/daily/checkin";
import { cn } from "@/lib/utils";

/** Laisse voir la sélection avant de passer à l'étape suivante. */
const AUTO_NEXT_MS = 280;

/**
 * Check-in du soir, en 10 secondes : une question par écran, avance automatique dès qu'un
 * tap suffit. Le texte libre final part dans le dump (même écran de validation).
 */
export function CheckinSheet({
  open,
  onClose,
  steps,
}: {
  open: boolean;
  onClose: () => void;
  steps: CheckinStep[];
}) {
  const t = useTranslations("daily.checkin");
  const tRoutines = useTranslations("routines");
  const tSport = useTranslations("sport");
  const tBudget = useTranslations("budget");
  const tFood = useTranslations("food");
  const router = useRouter();
  const capture = useCapture();
  const uid = useId();
  const [index, setIndex] = useState(0);
  const [mood, setMood] = useState<string[]>([]);
  const [energy, setEnergy] = useState<number | null>(null);
  const [reading, setReading] = useState<ReadingAnswer | null>(null);
  const [pages, setPages] = useState("");
  const [outcomes, setOutcomes] = useState<Record<string, TaskOutcome>>({});
  const [habitOutcomes, setHabitOutcomes] = useState<Record<string, HabitOutcome>>({});
  const [workoutDone, setWorkoutDone] = useState<boolean | null>(null);
  const [spending, setSpending] = useState("");
  const [mealStatus, setMealStatus] = useState<"COOKED" | "OTHER" | "OUT" | null>(null);
  const [more, setMore] = useState("");
  const [error, setError] = useState(false);
  const [saving, startSaving] = useTransition();

  const step = steps[index];
  const last = index === steps.length - 1;

  function next() {
    setIndex((current) => Math.min(current + 1, steps.length - 1));
  }
  function nextSoon() {
    window.setTimeout(next, AUTO_NEXT_MS);
  }

  function finish() {
    setError(false);
    const readingStep = steps.find((s) => s.kind === "reading");
    const workoutStep = steps.find((s) => s.kind === "workout");
    const mealStep = steps.find((s) => s.kind === "meal");
    startSaving(async () => {
      const result = await completeCheckin({
        mood: mood[0] ?? "—",
        energy,
        reading:
          readingStep?.kind === "reading" && reading
            ? {
                bookId: readingStep.book.id,
                answer: reading,
                pages: reading !== "no" && pages ? Number(pages) : null,
              }
            : null,
        tasks: Object.entries(outcomes).map(([id, outcome]) => ({ id, outcome })),
        habits: Object.entries(habitOutcomes).map(([id, outcome]) => ({ id, outcome })),
        meal:
          mealStep?.kind === "meal" && mealStatus
            ? { mealId: mealStep.meal.id, status: mealStatus }
            : null,
        workout:
          workoutStep?.kind === "workout" && workoutDone !== null
            ? {
                sessionId: workoutStep.session.id,
                title: workoutStep.session.title,
                done: workoutDone,
              }
            : null,
      });
      if (!result.ok) {
        setError(true);
        return;
      }
      onClose();
      router.refresh();
      // Dépenses du jour et « Autre chose ? » : un seul passage dans le dump.
      const text = [spending.trim(), more.trim()].filter(Boolean).join("\n");
      if (text && capture) {
        capture.openCapture({
          text,
          onDumpCreated: (dumpId) => void linkCheckinDump({ checkinId: result.checkinId, dumpId }),
        });
      }
    });
  }

  const canFinish = mood.length > 0;

  return (
    <Sheet open={open} onClose={onClose} title={t("sheetTitle")} busy={saving}>
      <div className="flex flex-col gap-7">
        <LiquidTube
          percent={((index + 1) / steps.length) * 100}
          label={t("progress", { current: index + 1, total: steps.length })}
          bounceKey={index}
        />

        <div
          key={index}
          className="flex min-h-64 animate-slide-next flex-col gap-6 motion-reduce:animate-none"
        >
          {step.kind === "mood" ? (
            <ChipGroup
              legend={t("mood.title")}
              options={MOODS.map((value) => ({ value, label: t(`mood.options.${value}`) }))}
              value={mood}
              onChange={(value) => {
                setMood(value);
                // Puce choisie : on avance ; mot libre : l'utilisateur tape, puis « Suivant ».
                if (value.length > 0 && MOODS.some((key) => key === value[0])) nextSoon();
              }}
              other={{
                label: t("mood.other"),
                inputLabel: t("mood.otherLabel"),
                placeholder: t("mood.otherPlaceholder"),
              }}
            />
          ) : null}

          {step.kind === "energy" ? (
            <fieldset className="flex flex-col gap-5">
              <legend className="mb-5 font-display text-2xl font-semibold tracking-tight">
                {t("energy.title")}
              </legend>
              <div className="flex items-end justify-between gap-2">
                {[1, 2, 3, 4, 5].map((value) => {
                  const pressed = energy === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={pressed}
                      aria-label={t("energy.value", { value })}
                      onClick={() => {
                        setEnergy(value);
                        nextSoon();
                      }}
                      className={cn(
                        "relative grid shrink-0 place-items-center font-display text-lg font-semibold tabular-nums transition-transform duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-90 motion-reduce:transition-none",
                        // Bulles de plus en plus grandes : l'énergie qui monte.
                        ["size-11", "size-12", "size-14", "size-15", "size-16"][value - 1],
                        pressed ? "text-on-accent" : "text-soft",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-0 rounded-blob transition-colors duration-200 motion-reduce:transition-none",
                          pressed
                            ? "animate-blob bg-accent inset-shadow-button motion-reduce:animate-none"
                            : "border border-border bg-surface",
                          [
                            "",
                            "[animation-delay:-1s]",
                            "[animation-delay:-2s]",
                            "[animation-delay:-3s]",
                            "[animation-delay:-4s]",
                          ][value - 1],
                        )}
                      />
                      <span className="relative">{value}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-between text-xs text-muted">
                <span>{t("energy.low")}</span>
                <span>{t("energy.high")}</span>
              </div>
            </fieldset>
          ) : null}

          {step.kind === "reading" ? (
            <div className="flex flex-col gap-5">
              <ChipGroup
                legend={t("reading.title")}
                hint={`« ${step.book.title} »`}
                options={READING_ANSWERS.map((value) => ({
                  value,
                  label: t(`reading.options.${value}`),
                }))}
                value={reading ? [reading] : []}
                onChange={(value) => {
                  const answer = READING_ANSWERS.find((key) => key === value[0]) ?? null;
                  setReading(answer);
                  if (answer === "no") nextSoon();
                }}
              />
              {reading && reading !== "no" ? (
                <div className="flex animate-rise flex-col gap-2 motion-reduce:animate-none">
                  <p className="text-sm text-soft">{t("reading.pages")}</p>
                  <div className="w-32">
                    <BareInput
                      id={`${uid}-pages`}
                      label={t("reading.pages")}
                      placeholder={t("reading.pagesPlaceholder")}
                      inputMode="numeric"
                      value={pages}
                      onChange={(event) =>
                        setPages(event.target.value.replace(/\D/g, "").slice(0, 4))
                      }
                    />
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {step.kind === "workout" ? (
            <ChipGroup
              legend={tSport("checkin.title")}
              hint={tSport("checkin.hint", { title: step.session.title })}
              options={[
                { value: "yes", label: tSport("checkin.yes") },
                { value: "no", label: tSport("checkin.no") },
              ]}
              value={workoutDone === null ? [] : [workoutDone ? "yes" : "no"]}
              onChange={(value) => {
                if (!value[0]) {
                  setWorkoutDone(null);
                  return;
                }
                setWorkoutDone(value[0] === "yes");
                nextSoon();
              }}
            />
          ) : null}

          {step.kind === "habits" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-2xl font-semibold tracking-tight">
                  {tRoutines("checkin.title")}
                </h3>
                <p className="text-sm text-muted">{tRoutines("checkin.hint")}</p>
              </div>
              <ul className="flex flex-col divide-y divide-border">
                {step.habits.map((habit) => (
                  <li key={habit.id} className="flex flex-col gap-2.5 py-3.5">
                    <p className="font-medium">{habit.name}</p>
                    <div role="group" aria-label={habit.name} className="flex gap-2">
                      {HABIT_OUTCOMES.map((outcome) => {
                        const pressed = habitOutcomes[habit.id] === outcome;
                        return (
                          <button
                            key={outcome}
                            type="button"
                            aria-pressed={pressed}
                            onClick={() =>
                              setHabitOutcomes((current) => {
                                const copy = { ...current };
                                if (pressed) delete copy[habit.id];
                                else copy[habit.id] = outcome;
                                return copy;
                              })
                            }
                            className={cn(
                              "h-9 rounded-full border px-4 text-sm font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none",
                              pressed
                                ? outcome === "done"
                                  ? "animate-squish-in border-module-routine bg-module-routine text-on-accent motion-reduce:animate-none"
                                  : "animate-squish-in border-fg/30 bg-fg/10 text-fg motion-reduce:animate-none"
                                : "border-border bg-surface text-soft hover:text-fg",
                            )}
                          >
                            {outcome === "done"
                              ? tRoutines("checkin.done")
                              : tRoutines("checkin.notToday")}
                          </button>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {step.kind === "tasks" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-2xl font-semibold tracking-tight">
                  {t("tasks.title")}
                </h3>
                <p className="text-sm text-muted">{t("tasks.hint")}</p>
              </div>
              <ul className="flex flex-col divide-y divide-border">
                {step.tasks.map((task) => (
                  <li key={task.id} className="flex flex-col gap-2.5 py-3.5">
                    <p className="flex items-baseline gap-3">
                      {task.time ? (
                        <span className="font-display text-sm text-muted tabular-nums">
                          {task.time}
                        </span>
                      ) : null}
                      <span className="font-medium">{task.title}</span>
                    </p>
                    <div role="group" aria-label={task.title} className="flex gap-2">
                      {TASK_OUTCOMES.map((outcome) => {
                        const pressed = outcomes[task.id] === outcome;
                        return (
                          <button
                            key={outcome}
                            type="button"
                            aria-pressed={pressed}
                            onClick={() =>
                              setOutcomes((current) => {
                                const copy = { ...current };
                                if (pressed) delete copy[task.id];
                                else copy[task.id] = outcome;
                                return copy;
                              })
                            }
                            className={cn(
                              "h-9 rounded-full border px-4 text-sm font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none",
                              pressed
                                ? outcome === "done"
                                  ? "animate-squish-in border-accent bg-accent text-on-accent motion-reduce:animate-none"
                                  : "animate-squish-in border-fg/30 bg-fg/10 text-fg motion-reduce:animate-none"
                                : "border-border bg-surface text-soft hover:text-fg",
                            )}
                          >
                            {t(`tasks.${outcome}`)}
                          </button>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {step.kind === "meal" ? (
            <ChipGroup
              legend={tFood("checkin.title")}
              hint={tFood("checkin.hint", { title: step.meal.title })}
              options={(["COOKED", "OTHER", "OUT"] as const).map((value) => ({
                value,
                label: tFood(`checkin.${value}`),
              }))}
              value={mealStatus ? [mealStatus] : []}
              onChange={(value) => {
                const picked =
                  (["COOKED", "OTHER", "OUT"] as const).find((v) => v === value[0]) ?? null;
                setMealStatus(picked);
                if (picked) nextSoon();
              }}
            />
          ) : null}

          {step.kind === "expenses" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-2xl font-semibold tracking-tight">
                  {tBudget("checkin.title")}
                </h3>
                <p className="text-sm text-muted">{tBudget("checkin.hint")}</p>
              </div>
              <BareTextarea
                id={`${uid}-spending`}
                label={tBudget("checkin.title")}
                placeholder={tBudget("checkin.placeholder")}
                rows={3}
                maxLength={1000}
                value={spending}
                onChange={(event) => setSpending(event.target.value)}
              />
            </div>
          ) : null}

          {step.kind === "more" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-2xl font-semibold tracking-tight">
                  {t("more.title")}
                </h3>
                <p className="text-sm text-muted">{t("more.hint")}</p>
              </div>
              <BareTextarea
                id={`${uid}-more`}
                label={t("more.title")}
                placeholder={t("more.placeholder")}
                rows={3}
                maxLength={2000}
                value={more}
                onChange={(event) => setMore(event.target.value)}
              />
            </div>
          ) : null}
        </div>

        {error ? (
          <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
            {t("error")}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          {index > 0 ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("back")}
              onClick={() => setIndex(index - 1)}
              disabled={saving}
            >
              <ArrowLeftIcon />
            </Button>
          ) : (
            <span />
          )}
          {last ? (
            <Button size="lg" onClick={finish} loading={saving} disabled={!canFinish}>
              {t("finish")}
            </Button>
          ) : (
            <Button
              size="lg"
              variant={stepAnswered(step) ? "primary" : "secondary"}
              onClick={next}
              // L'humeur est la seule réponse obligatoire.
              disabled={step.kind === "mood" && !stepAnswered(step)}
            >
              {stepAnswered(step) ? t("next") : t("skip")}
              <ArrowRightIcon className="transition-transform duration-200 group-hover/button:translate-x-1 motion-reduce:transition-none" />
            </Button>
          )}
        </div>
      </div>
    </Sheet>
  );

  function stepAnswered(current: CheckinStep): boolean {
    switch (current.kind) {
      case "mood":
        return mood.length > 0;
      case "energy":
        return energy !== null;
      case "reading":
        return reading !== null;
      case "tasks":
        return Object.keys(outcomes).length > 0;
      case "habits":
        return Object.keys(habitOutcomes).length > 0;
      case "workout":
        return workoutDone !== null;
      case "expenses":
        return spending.trim().length > 0;
      case "meal":
        return mealStatus !== null;
      case "more":
        return more.trim().length > 0;
    }
  }
}
