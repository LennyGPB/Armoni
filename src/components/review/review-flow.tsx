"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition, type CSSProperties, type FormEvent, type ReactNode } from "react";

import { XP_EVENT } from "@/components/progress/xp-feedback";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { CheckIcon, CloseIcon, PlusIcon } from "@/components/ui/icons";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import { completeReviewAction, rescheduleTaskAction, skipReviewAction } from "@/lib/actions/review";
import { setTaskStatus } from "@/lib/actions/tasks";
import { BADGES } from "@/lib/progress/badges";
import { isQuestMetric, METRICS, type QuestMetric } from "@/lib/progress/quests";
import type { IntentionDraft, IntentionOption } from "@/lib/review/ai";
import type { Figure, ReviewFacts } from "@/lib/review/facts";
import type { IntentionChoice, ReviewChoices } from "@/lib/review/service";
import { cn } from "@/lib/utils";
import { applyAdjustment, dismissAdjustment } from "@/modules/routines/actions";

const CARD = "rounded-4xl bg-surface/70 p-6 inset-shadow-glass";
const EYEBROW = "text-xs font-semibold tracking-[0.2em] text-accent uppercase";
const MAX_INTENTIONS = 2;

type StepKey = "brief" | "figures" | "progress" | "lingering" | "observations" | "next";

const TONE: Record<Figure["key"], "accent" | "budget" | "sport" | "read" | "routine" | "food"> = {
  spent: "budget",
  workouts: "sport",
  workoutMinutes: "sport",
  readingDays: "read",
  pages: "read",
  habitRate: "routine",
  mealsCooked: "food",
  tasksDone: "accent",
  checkins: "accent",
};

const PREVIOUS_BAR: Record<(typeof TONE)[Figure["key"]], string> = {
  accent: "bg-accent/30",
  budget: "bg-module-budget/30",
  sport: "bg-module-sport/30",
  read: "bg-module-read/30",
  routine: "bg-module-routine/30",
  food: "bg-module-food/30",
};

/** Jour local (AAAA-MM-JJ) → date stable pour l'affichage (midi UTC). */
const noon = (day: string) => new Date(`${day}T12:00:00Z`);

/**
 * La revue de la semaine, étape par étape : en bref, chiffres, progression, ce qui traîne,
 * observations, semaine suivante (et intentions), puis la fin (XP discret).
 */
export function ReviewFlow({
  weekStart,
  today,
  facts,
  summary,
  proposals,
  options,
}: {
  weekStart: string;
  today: string;
  facts: ReviewFacts;
  summary: string;
  proposals: IntentionDraft[];
  options: IntentionOption[];
}) {
  const t = useTranslations("review");
  const format = useFormatter();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [stepIndex, setStepIndex] = useState(0);
  const [taskChoices, setTaskChoices] = useState<ReviewChoices["tasks"]>({});
  const [habitChoices, setHabitChoices] = useState<ReviewChoices["habits"]>({});
  const [intentions, setIntentions] = useState<IntentionChoice[]>([]);
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);

  const steps: StepKey[] = [
    "brief",
    "figures",
    ...(facts.progress ? (["progress"] as const) : []),
    ...(facts.lingering.tasks.length + facts.lingering.habits.length > 0
      ? (["lingering"] as const)
      : []),
    ...(facts.observations.length > 0 ? (["observations"] as const) : []),
    "next",
  ];
  const step = steps[stepIndex];
  const last = stepIndex === steps.length - 1;

  const money = (minor: number) =>
    format.number(minor / 100, { style: "currency", currency: facts.currency });
  const dayLabel = (day: string, weekday = true) =>
    format.dateTime(noon(day), {
      ...(weekday ? { weekday: "long" } : {}),
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });

  function finish() {
    setError(false);
    startTransition(async () => {
      const result = await completeReviewAction({
        weekStart,
        tasks: taskChoices,
        habits: habitChoices,
        intentions,
      });
      if (!result.ok) return setError(true);
      setDone(intentions.length);
      window.dispatchEvent(new Event(XP_EVENT));
      router.refresh();
    });
  }

  function skip() {
    startTransition(async () => {
      const result = await skipReviewAction(weekStart);
      if (!result.ok) return setError(true);
      router.push("/");
    });
  }

  if (done !== null)
    return (
      <section
        className={cn(
          CARD,
          "flex animate-rise flex-col items-center gap-5 py-10 text-center motion-reduce:animate-none",
        )}
      >
        <FluidEntity size="lg" lively className="size-28" />
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-2xl font-semibold tracking-tight">{t("end.title")}</h2>
          <p className="text-sm text-soft">{t("end.body")}</p>
          {done > 0 ? (
            <p className="text-sm text-accent">{t("end.intentions", { count: done })}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/" className={buttonVariants({ variant: "primary" })}>
            {t("end.home")}
          </Link>
          <Link href="/progress" className={buttonVariants({ variant: "secondary" })}>
            {t("end.quests")}
          </Link>
        </div>
      </section>
    );

  return (
    <div className="flex flex-col gap-6">
      {/* Avancée : une jauge liquide et l'étape en cours. */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-xs text-muted tabular-nums">
            {t("stepOf", { current: stepIndex + 1, total: steps.length })}
          </span>
          {confirmSkip ? null : (
            <button
              type="button"
              onClick={() => setConfirmSkip(true)}
              className="rounded-full text-xs text-muted outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
            >
              {t("skip")}
            </button>
          )}
        </div>
        <LiquidProgress
          value={stepIndex + 1}
          max={steps.length}
          size="sm"
          label={t("stepOf", { current: stepIndex + 1, total: steps.length })}
        />
      </div>

      {confirmSkip ? (
        <div role="alert" className={cn(CARD, "flex flex-wrap items-center gap-3 py-4")}>
          <span className="flex-1 text-sm">{t("skipConfirm")}</span>
          <Button size="sm" variant="secondary" onClick={skip} loading={isPending}>
            {t("skipYes")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirmSkip(false)}>
            {t("cancel")}
          </Button>
        </div>
      ) : null}

      <section
        key={step}
        aria-labelledby="review-step"
        className="flex animate-rise flex-col gap-5 motion-reduce:animate-none"
      >
        <h2 id="review-step" className="font-display text-2xl font-semibold tracking-tight">
          {t(`steps.${step}`)}
        </h2>

        {step === "brief" ? <BriefStep facts={facts} summary={summary} money={money} /> : null}
        {step === "figures" ? <FiguresStep facts={facts} money={money} /> : null}
        {step === "progress" && facts.progress ? <ProgressStep progress={facts.progress} /> : null}
        {step === "lingering" ? (
          <LingeringStep
            facts={facts}
            today={today}
            dayLabel={dayLabel}
            taskChoices={taskChoices}
            setTaskChoice={(id, choice) => setTaskChoices((c) => ({ ...c, [id]: choice }))}
            habitChoices={habitChoices}
            setHabitChoice={(id, choice) => setHabitChoices((c) => ({ ...c, [id]: choice }))}
          />
        ) : null}
        {step === "observations" ? <ObservationsStep facts={facts} /> : null}
        {step === "next" ? (
          <NextStep
            facts={facts}
            money={money}
            dayLabel={dayLabel}
            proposals={proposals}
            options={options}
            intentions={intentions}
            setIntentions={setIntentions}
          />
        ) : null}
      </section>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t("error")}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        {stepIndex > 0 ? (
          <Button variant="ghost" onClick={() => setStepIndex((i) => i - 1)}>
            {t("back")}
          </Button>
        ) : (
          <span />
        )}
        {last ? (
          <Button onClick={finish} loading={isPending}>
            {t("finish")}
          </Button>
        ) : (
          <Button
            onClick={() => {
              setStepIndex((i) => i + 1);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            {t("next")}
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── 1. En bref ─────────────────────────────────────────────

function BriefStep({
  facts,
  summary,
  money,
}: {
  facts: ReviewFacts;
  summary: string;
  money: (minor: number) => string;
}) {
  const t = useTranslations("review");
  const tDump = useTranslations("dump.categories");
  const quiet = facts.figures.every((f) => f.current === 0);
  const { bestHabit, topCategory, booksFinished } = facts.highlights;
  const categoryLabel = (key: string) =>
    (tDump.has(key as never) ? tDump(key as never) : key) as string;
  return (
    <div className={cn(CARD, "flex flex-col gap-5")}>
      <div className="flex items-start gap-4">
        <FluidEntity size="sm" listening className="size-12 shrink-0" />
        <p className="pt-1 font-display text-lg leading-relaxed text-fg">
          {summary || (quiet ? t("brief.quiet") : t("brief.fallback"))}
        </p>
      </div>
      {bestHabit || topCategory || booksFinished.length > 0 ? (
        <ul className="flex flex-col gap-2 text-sm text-soft">
          {bestHabit ? (
            <Highlight>
              {t("figures.bestHabit", { name: bestHabit.name, count: bestHabit.checks })}
            </Highlight>
          ) : null}
          {topCategory ? (
            <Highlight>
              {t("figures.topCategory", {
                category: categoryLabel(topCategory.category),
                amount: money(topCategory.amount),
              })}
            </Highlight>
          ) : null}
          {booksFinished.map((title) => (
            <Highlight key={title}>{t("figures.bookFinished", { title })}</Highlight>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Highlight({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span
        aria-hidden
        className="mt-[0.55em] size-1.5 shrink-0 rotate-45 rounded-drop bg-accent"
      />
      <span>{children}</span>
    </li>
  );
}

// ─── 2. Chiffres ────────────────────────────────────────────

function FiguresStep({ facts, money }: { facts: ReviewFacts; money: (minor: number) => string }) {
  const t = useTranslations("review.figures");
  const value = (figure: Figure, n: number) =>
    figure.unit === "money"
      ? money(n)
      : figure.unit === "minutes"
        ? t("minutes", { count: n })
        : figure.unit === "percent"
          ? t("percent", { count: n })
          : String(n);
  return (
    <ul className="flex flex-col gap-3">
      {facts.figures.map((figure) => {
        const max = Math.max(figure.current, figure.previous, 1);
        const trend =
          figure.current === figure.previous
            ? "same"
            : figure.current > figure.previous
              ? "up"
              : "down";
        return (
          <li key={figure.key} className={cn(CARD, "flex flex-col gap-3 p-5")}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium text-soft">{t(figure.key)}</span>
              <span className="font-display text-2xl font-semibold tabular-nums">
                {value(figure, figure.current)}
              </span>
            </div>
            <LiquidProgress
              value={figure.current}
              max={max}
              size="sm"
              tone={TONE[figure.key]}
              label={t(figure.key)}
              valueText={value(figure, figure.current)}
            />
            {/* La semaine d'avant : une barre plus discrète, à la même échelle. */}
            <div aria-hidden className="h-1.5 w-full overflow-hidden rounded-full bg-fg/5">
              <div
                className={cn("h-full w-(--fill) rounded-full", PREVIOUS_BAR[TONE[figure.key]])}
                style={
                  { "--fill": `${Math.round((figure.previous / max) * 100)}%` } as CSSProperties
                }
              />
            </div>
            <p className="flex justify-between gap-3 text-xs text-muted">
              <span className="tabular-nums">
                {t("previous", { value: value(figure, figure.previous) })}
              </span>
              <span>{t(trend)}</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

// ─── 3. Progression ─────────────────────────────────────────

function ProgressStep({ progress }: { progress: NonNullable<ReviewFacts["progress"]> }) {
  const t = useTranslations("review.progress");
  const tProgress = useTranslations("progress");
  const questLabel = (title: string) =>
    isQuestMetric(title) ? tProgress(`quests.defaultTitle.${title}`) : title;
  const badges = progress.badges.flatMap((key) => {
    const badge = BADGES.find((b) => b.key === key);
    return badge ? [tProgress(`badges.items.${badge.key}.name`)] : [];
  });
  return (
    <div className={cn(CARD, "flex flex-col gap-5")}>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-display text-3xl font-semibold text-accent tabular-nums">
          {t("xpWeek", { xp: progress.xpWeek })}
        </span>
        <span className="text-sm text-soft">
          {t("level", { level: progress.level })} · {t("streak", { count: progress.streakDays })}
        </span>
      </div>
      {progress.questsDone.length + progress.questsFailed.length === 0 ? (
        <p className="text-sm text-muted">{t("noQuests")}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {progress.questsDone.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className={EYEBROW}>{t("questsDone")}</h3>
              <ul className="flex flex-col gap-1.5 text-sm">
                {progress.questsDone.map((quest, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckIcon className="size-4 text-accent" />
                    <span className="flex-1">{questLabel(quest.title)}</span>
                    <span className="text-xs text-accent tabular-nums">+{quest.xp} XP</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {progress.questsFailed.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">
                {t("questsFailed")}
              </h3>
              <ul className="flex flex-col gap-1.5 text-sm text-soft">
                {progress.questsFailed.map((quest, i) => (
                  <li key={i}>{questLabel(quest.title)}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
      {badges.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className={EYEBROW}>{t("badges")}</h3>
          <ul className="flex flex-wrap gap-2">
            {badges.map((name) => (
              <li
                key={name}
                className="rounded-full border border-accent/25 bg-accent/10 px-3 py-1.5 text-xs font-medium text-fg"
              >
                {name}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

// ─── 4. Ce qui traîne ───────────────────────────────────────

function LingeringStep({
  facts,
  today,
  dayLabel,
  taskChoices,
  setTaskChoice,
  habitChoices,
  setHabitChoice,
}: {
  facts: ReviewFacts;
  today: string;
  dayLabel: (day: string, weekday?: boolean) => string;
  taskChoices: ReviewChoices["tasks"];
  setTaskChoice: (id: string, choice: ReviewChoices["tasks"][string]) => void;
  habitChoices: ReviewChoices["habits"];
  setHabitChoice: (id: string, choice: ReviewChoices["habits"][string]) => void;
}) {
  const t = useTranslations("review.lingering");
  const { tasks, habits } = facts.lingering;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-soft">{t("intro")}</p>
      {tasks.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h3 className={EYEBROW}>{t("tasks")}</h3>
          <ul className="flex flex-col gap-3">
            {tasks.map((task) => (
              <TaskTriage
                key={task.id}
                task={task}
                today={today}
                dayLabel={dayLabel}
                choice={taskChoices[task.id]}
                onChoice={(choice) => setTaskChoice(task.id, choice)}
              />
            ))}
          </ul>
        </div>
      ) : null}
      {habits.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h3 className={EYEBROW}>{t("habits")}</h3>
          <ul className="flex flex-col gap-3">
            {habits.map((habit) => (
              <HabitAdjust
                key={habit.id}
                habit={habit}
                choice={habitChoices[habit.id]}
                onChoice={(choice) => setHabitChoice(habit.id, choice)}
              />
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function TaskTriage({
  task,
  today,
  dayLabel,
  choice,
  onChoice,
}: {
  task: ReviewFacts["lingering"]["tasks"][number];
  today: string;
  dayLabel: (day: string, weekday?: boolean) => string;
  choice: ReviewChoices["tasks"][string] | undefined;
  onChoice: (choice: ReviewChoices["tasks"][string]) => void;
}) {
  const t = useTranslations("review.lingering");
  const tReview = useTranslations("review");
  const [picking, setPicking] = useState(false);
  const [day, setDay] = useState(today);
  const [isPending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const run = (action: () => Promise<{ ok: boolean }>, next: ReviewChoices["tasks"][string]) =>
    startTransition(async () => {
      setFailed(false);
      const result = await action();
      if (result.ok) {
        onChoice(next);
        setPicking(false);
      } else setFailed(true);
    });

  const max = new Date(Date.parse(`${today}T12:00:00Z`) + 28 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  return (
    <li className={cn(CARD, "flex flex-col gap-3 p-5")}>
      <div className="flex flex-col gap-1">
        <span className="font-medium">{task.title}</span>
        <span className="text-xs text-muted">
          {task.postponed >= 2
            ? t("postponed", { count: task.postponed })
            : t("overdue", { days: task.overdueDays })}
        </span>
      </div>
      {choice ? (
        <p className="flex items-center gap-2 text-sm text-accent">
          <CheckIcon className="size-4" />
          {choice === "keep"
            ? t("kept")
            : choice === "reschedule"
              ? `${t("rescheduled")} · ${dayLabel(day)}`
              : t("dropped")}
        </p>
      ) : picking ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            run(() => rescheduleTaskAction({ id: task.id, day }), "reschedule");
          }}
        >
          <label htmlFor={`day-${task.id}`} className="sr-only">
            {t("dayLabel", { title: task.title })}
          </label>
          <input
            id={`day-${task.id}`}
            type="date"
            value={day}
            min={today}
            max={max}
            required
            onChange={(event) => setDay(event.target.value)}
            className="h-9 rounded-full border border-border bg-surface px-3 text-sm text-fg outline-none focus-visible:border-accent"
          />
          <Button type="submit" size="sm" loading={isPending}>
            {t("confirm")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setPicking(false)}>
            <CloseIcon />
          </Button>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => onChoice("keep")}>
            {t("keep")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPicking(true)}>
            {t("reschedule")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            loading={isPending}
            onClick={() => run(() => setTaskStatus({ id: task.id, status: "SKIPPED" }), "drop")}
          >
            {t("drop")}
          </Button>
        </div>
      )}
      {failed ? (
        <p role="alert" className="text-xs text-danger">
          {tReview("error")}
        </p>
      ) : null}
    </li>
  );
}

function HabitAdjust({
  habit,
  choice,
  onChoice,
}: {
  habit: ReviewFacts["lingering"]["habits"][number];
  choice: ReviewChoices["habits"][string] | undefined;
  onChoice: (choice: ReviewChoices["habits"][string]) => void;
}) {
  const t = useTranslations("review.lingering");
  const [isPending, startTransition] = useTransition();
  const { adjustment } = habit;
  const proposal =
    adjustment.kind === "frequency"
      ? t("adjust.frequency", { count: adjustment.timesPerWeek })
      : adjustment.kind === "duration"
        ? t("adjust.duration", { minutes: adjustment.minutes })
        : t("adjust.pause");
  const run = (apply: boolean) =>
    startTransition(async () => {
      const result = await (apply ? applyAdjustment(habit.id) : dismissAdjustment(habit.id));
      if (result.ok) onChoice(apply ? "adjusted" : "kept");
    });
  return (
    <li className={cn(CARD, "flex flex-col gap-3 p-5")}>
      <div className="flex flex-col gap-1">
        <span className="font-medium">{habit.name}</span>
        <span className="text-xs text-muted">
          {t("regularity", { percent: habit.regularityPercent })}
        </span>
      </div>
      {choice ? (
        <p className="flex items-center gap-2 text-sm text-accent">
          <CheckIcon className="size-4" />
          {choice === "adjusted" ? `${t("applied")} · ${proposal}` : t("habitKept")}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => run(true)} loading={isPending}>
            {t("apply")} · {proposal}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => run(false)} disabled={isPending}>
            {t("keepHabit")}
          </Button>
        </div>
      )}
    </li>
  );
}

// ─── 5. Observations ────────────────────────────────────────

function ObservationsStep({ facts }: { facts: ReviewFacts }) {
  const t = useTranslations("review.observations");
  const format = useFormatter();
  return (
    <div className={cn(CARD, "flex flex-col gap-4")}>
      <p className="text-sm text-muted">{t("intro")}</p>
      <ul className="flex flex-col gap-3">
        {facts.observations.map((obs) => (
          <Highlight key={obs.kind}>
            <span className="text-fg">
              {obs.kind === "readingMoment"
                ? t("readingMoment", { moment: t(`moments.${obs.moment}`), percent: obs.percent })
                : obs.kind === "energyWorkout"
                  ? t("energyWorkout", {
                      with: format.number(obs.withWorkout, { maximumFractionDigits: 1 }),
                      without: format.number(obs.withoutWorkout, { maximumFractionDigits: 1 }),
                    })
                  : t("weekendSpending", { percent: obs.percent })}
            </span>
          </Highlight>
        ))}
      </ul>
      <p className="text-xs text-muted">{t("caution")}</p>
    </div>
  );
}

// ─── 6. Semaine prochaine ───────────────────────────────────

function NextStep({
  facts,
  money,
  dayLabel,
  proposals,
  options,
  intentions,
  setIntentions,
}: {
  facts: ReviewFacts;
  money: (minor: number) => string;
  dayLabel: (day: string, weekday?: boolean) => string;
  proposals: IntentionDraft[];
  options: IntentionOption[];
  intentions: IntentionChoice[];
  setIntentions: (update: (list: IntentionChoice[]) => IntentionChoice[]) => void;
}) {
  const t = useTranslations("review.nextWeek");
  const { nextWeek } = facts;
  const planned = nextWeek.tasks.length + nextWeek.trips.length > 0;
  const modules = [
    nextWeek.mealPlanReady !== null
      ? {
          key: "meal",
          label: t("mealPlan"),
          status: nextWeek.mealPlanReady ? t("mealReady") : t("mealTodo"),
          ok: nextWeek.mealPlanReady,
          href: "/food",
        }
      : null,
    facts.figures.some((f) => f.key === "workouts")
      ? {
          key: "sport",
          label: t("sport"),
          status: t("sessions", { count: nextWeek.plannedSessions }),
          ok: nextWeek.plannedSessions > 0,
          href: "/sport/program",
        }
      : null,
    nextWeek.envelope !== null || facts.figures.some((f) => f.key === "spent")
      ? {
          key: "budget",
          label: t("budget"),
          status: nextWeek.envelope !== null ? money(nextWeek.envelope) : t("noEnvelope"),
          ok: nextWeek.envelope !== null,
          href: "/budget",
        }
      : null,
  ].filter((m) => m !== null);

  return (
    <div className="flex flex-col gap-6">
      <div className={cn(CARD, "flex flex-col gap-3")}>
        <h3 className={EYEBROW}>{t("planned")}</h3>
        {planned ? (
          <ul className="flex flex-col gap-2 text-sm">
            {nextWeek.trips.map((trip) => (
              <Highlight key={trip.title}>
                {t("trip", { title: trip.title, date: dayLabel(trip.startDay) })}
              </Highlight>
            ))}
            {nextWeek.tasks.map((task, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3">
                <span>{task.title}</span>
                <span className="shrink-0 text-xs text-muted">{dayLabel(task.day)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t("nothingPlanned")}</p>
        )}
      </div>

      {modules.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h3 className={EYEBROW}>{t("modules")}</h3>
          <ul className="flex flex-col gap-2">
            {modules.map((module) => (
              <li key={module.key}>
                <Link
                  href={module.href}
                  className={cn(
                    CARD,
                    "flex items-center gap-3 p-4 outline-none hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-2.5 rotate-45 rounded-drop",
                      module.ok ? "bg-accent" : "bg-fg/20",
                    )}
                  />
                  <span className="flex-1 text-sm font-medium">{module.label}</span>
                  <span className="text-xs text-muted">{module.status}</span>
                  <span className="text-xs font-medium text-accent">{t("check")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <IntentionPicker
        proposals={proposals}
        options={options}
        intentions={intentions}
        setIntentions={setIntentions}
      />
    </div>
  );
}

function IntentionPicker({
  proposals,
  options,
  intentions,
  setIntentions,
}: {
  proposals: IntentionDraft[];
  options: IntentionOption[];
  intentions: IntentionChoice[];
  setIntentions: (update: (list: IntentionChoice[]) => IntentionChoice[]) => void;
}) {
  const t = useTranslations("review.intentions");
  const tProgress = useTranslations("progress");
  const [writing, setWriting] = useState(false);
  const [title, setTitle] = useState("");
  const [metric, setMetric] = useState<QuestMetric | null>(null);
  const [target, setTarget] = useState(0);
  const full = intentions.length >= MAX_INTENTIONS;
  const option = options.find((o) => o.metric === metric);
  const goal = (m: QuestMetric, n: number) => tProgress(`quests.metric.${m}`, { target: n });

  const isChosen = (draft: IntentionDraft) =>
    intentions.some((i) => i.origin === "AI" && i.metric === draft.metric);
  const toggle = (draft: IntentionDraft) =>
    setIntentions((list) =>
      isChosen(draft)
        ? list.filter((i) => !(i.origin === "AI" && i.metric === draft.metric))
        : list.length >= MAX_INTENTIONS
          ? list
          : [...list, { ...draft, origin: "AI" }],
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-lg font-semibold tracking-tight">{t("title")}</h3>
        <span className="text-xs text-muted tabular-nums">
          {t("count", { count: intentions.length })}
        </span>
      </div>
      <p className="text-sm text-soft">{t("hint")}</p>

      {proposals.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {proposals.map((draft) => {
            const chosen = isChosen(draft);
            return (
              <li key={draft.metric}>
                <button
                  type="button"
                  aria-pressed={chosen}
                  disabled={!chosen && full}
                  onClick={() => toggle(draft)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-4xl border p-4 text-left transition-[border-color,background-color,scale] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99] disabled:opacity-40",
                    chosen
                      ? "border-accent/40 bg-accent/12 inset-shadow-glass"
                      : "border-fg/10 bg-surface/70 inset-shadow-glass hover:border-accent/30",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full border",
                      chosen ? "border-accent bg-accent text-on-accent" : "border-fg/20",
                    )}
                  >
                    {chosen ? <CheckIcon className="size-3.5" /> : null}
                  </span>
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="text-sm font-medium">{draft.title}</span>
                    <span className="text-xs text-muted">{goal(draft.metric, draft.target)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t("none")}</p>
      )}

      {intentions
        .filter((i) => i.origin === "USER")
        .map((intention) => (
          <div
            key={intention.title}
            className="flex items-center gap-3 rounded-4xl border border-accent/40 bg-accent/12 p-4 inset-shadow-glass"
          >
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium">{intention.title}</span>
              <span className="text-xs text-muted">{goal(intention.metric, intention.target)}</span>
            </span>
            <button
              type="button"
              aria-label={t("remove", { title: intention.title })}
              onClick={() => setIntentions((list) => list.filter((i) => i !== intention))}
              className="grid size-9 place-items-center rounded-full text-muted outline-none hover:bg-fg/6 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
            >
              <CloseIcon className="size-4" />
            </button>
          </div>
        ))}

      {writing ? (
        <form
          className={cn(CARD, "flex flex-col gap-4 p-5")}
          onSubmit={(event) => {
            event.preventDefault();
            if (!metric || !title.trim() || full) return;
            setIntentions((list) => [
              ...list,
              { metric, target, title: title.trim().slice(0, 60), origin: "USER" },
            ]);
            setWriting(false);
            setTitle("");
            setMetric(null);
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="intention-title" className="text-sm font-medium">
              {t("customLabel")}
            </label>
            <input
              id="intention-title"
              value={title}
              maxLength={60}
              autoFocus
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("customPlaceholder")}
              className="h-11 rounded-full border border-border bg-bg px-4 text-sm text-fg caret-accent outline-none placeholder:text-muted/80 focus-visible:border-accent"
            />
          </div>
          <ChipGroup
            legend={t("measure")}
            options={options.map((o) => ({
              value: o.metric,
              label: tProgress(`quests.defaultTitle.${o.metric}`),
            }))}
            value={metric ? [metric] : []}
            onChange={(value) => {
              const next = value.at(-1);
              if (next && isQuestMetric(next)) {
                setMetric(next);
                setTarget(options.find((o) => o.metric === next)?.min ?? 1);
              } else setMetric(null);
            }}
          />
          {option && METRICS[option.metric].max > 1 ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-soft">{goal(option.metric, target)}</span>
              <div className="flex items-center gap-1">
                <Button
                  size="icon"
                  variant="secondary"
                  aria-label={t("less")}
                  disabled={target <= option.min}
                  onClick={() => setTarget((n) => Math.max(option.min, n - 1))}
                >
                  <span aria-hidden className="text-lg leading-none">
                    −
                  </span>
                </Button>
                <Button
                  size="icon"
                  variant="secondary"
                  aria-label={t("more")}
                  disabled={target >= option.max}
                  onClick={() => setTarget((n) => Math.min(option.max, n + 1))}
                >
                  <PlusIcon />
                </Button>
              </div>
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setWriting(false)}>
              <CloseIcon />
            </Button>
            <Button type="submit" size="sm" disabled={!metric || !title.trim() || full}>
              {t("add")}
            </Button>
          </div>
        </form>
      ) : full ? (
        <p className="text-xs text-muted">{t("full")}</p>
      ) : (
        <Button variant="secondary" className="self-start" onClick={() => setWriting(true)}>
          <PlusIcon />
          {t("custom")}
        </Button>
      )}
    </div>
  );
}

// ─── Revue passée (lecture seule) ───────────────────────────

/** Une revue de l'historique : le bref, les chiffres, la progression et les choix faits. */
export function ReviewRecap({
  facts,
  summary,
  choices,
}: {
  facts: ReviewFacts;
  summary: string;
  choices: ReviewChoices;
}) {
  const t = useTranslations("review");
  const tProgress = useTranslations("progress");
  const format = useFormatter();
  const money = (minor: number) =>
    format.number(minor / 100, { style: "currency", currency: facts.currency });
  const sorted = facts.lingering.tasks.filter((task) => choices.tasks[task.id]);
  const label = {
    keep: t("lingering.kept"),
    reschedule: t("lingering.rescheduled"),
    drop: t("lingering.dropped"),
  };
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-semibold tracking-tight">{t("steps.brief")}</h2>
        <BriefStep facts={facts} summary={summary} money={money} />
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-semibold tracking-tight">{t("steps.figures")}</h2>
        <FiguresStep facts={facts} money={money} />
      </section>
      {facts.progress ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            {t("steps.progress")}
          </h2>
          <ProgressStep progress={facts.progress} />
        </section>
      ) : null}
      {facts.observations.length > 0 ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            {t("steps.observations")}
          </h2>
          <ObservationsStep facts={facts} />
        </section>
      ) : null}
      <section className={cn(CARD, "flex flex-col gap-3")}>
        <h2 className={EYEBROW}>{t("history.intentions")}</h2>
        {choices.intentions.length === 0 ? (
          <p className="text-sm text-muted">{t("history.noIntentions")}</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {choices.intentions.map((intention) => (
              <li key={intention.title} className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{intention.title}</span>
                <span className="text-xs text-muted">
                  {tProgress(`quests.metric.${intention.metric}`, { target: intention.target })}
                </span>
              </li>
            ))}
          </ul>
        )}
        {sorted.length > 0 ? (
          <>
            <h2 className={cn(EYEBROW, "mt-2")}>{t("history.tasks")}</h2>
            <ul className="flex flex-col gap-1.5 text-sm">
              {sorted.map((task) => (
                <li key={task.id} className="flex items-baseline justify-between gap-3">
                  <span>{task.title}</span>
                  <span className="text-xs text-muted">{label[choices.tasks[task.id]]}</span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
    </div>
  );
}
