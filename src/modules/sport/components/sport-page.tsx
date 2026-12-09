import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowRightIcon, DumbbellIcon, RepeatIcon, StarIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { SECTION_ACTION } from "@/components/ui/section-header";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { getUserClock } from "@/lib/daily/clock";
import { localInstant } from "@/lib/daily/day";
import { cn } from "@/lib/utils";
import { weekdayShort } from "@/modules/routines/format";

import { getSportOverview, type SportOverview } from "../service";
import type { WeekDayStatus } from "../week";
import { PlanStarter } from "./plan-starter";
import { ProgressChart } from "./progress-chart";

const DROP: Record<WeekDayStatus, string> = {
  done: "bg-module-sport",
  free: "bg-module-sport/45",
  today: "border-2 border-dashed border-module-sport",
  upcoming: "border-2 border-module-sport/60",
  missed: "bg-fg/15",
  rest: "size-1.5 rounded-full bg-fg/15 rotate-0",
};

/**
 * Page Sport (/sport) : la séance du jour (démarrer), la semaine en gouttes, les progrès et
 * les records, l'accès au programme et à l'historique. Sans programme : on le génère.
 */
export async function SportPage({ userId }: { userId: string }) {
  const clock = await getUserClock(userId);
  const [t, overview] = await Promise.all([getTranslations("sport"), getSportOverview(clock)]);

  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <h1 className="sr-only">{t("title")}</h1>
      {overview.plan ? (
        <>
          {/* Séance, semaine, progrès : trois blocs reliés par un col liquide. */}
          <div className="flex flex-col">
            <LinkedBlocks>
              <TodayCard overview={overview} today={clock.today} timeZone={clock.timeZone} />
              <WeekStrip overview={overview} today={clock.today} />
              <Progress overview={overview} />
            </LinkedBlocks>
          </div>
          <nav className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/sport/program" className={SECTION_ACTION}>
              {t("links.program")}
              <ArrowRightIcon />
            </Link>
            <Link href="/sport/history" className={SECTION_ACTION}>
              {t("links.history")}
              <ArrowRightIcon />
            </Link>
          </nav>
        </>
      ) : (
        <PlanStarter />
      )}
    </div>
  );
}

async function TodayCard({
  overview,
  today,
  timeZone,
}: {
  overview: SportOverview;
  today: string;
  timeZone: string;
}) {
  const [t, tMoments, format] = await Promise.all([
    getTranslations("sport"),
    getTranslations("routines.moments"),
    getFormatter(),
  ]);
  const session = overview.today;

  if (!session) {
    const next = overview.week.days.find((d) => d.day > today && d.status === "upcoming");
    return (
      <ToneBlock tone="sport" icon={DumbbellIcon} title={t("today.label")} titleId="sport-today">
        <div className="flex items-center gap-5 py-4">
          <FluidEntity size="md" listening className="shrink-0" />
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-xl font-semibold tracking-tight">
              {overview.todayDone ? t("today.done") : t("today.rest")}
            </h3>
            <p className="text-sm text-soft">
              {overview.todayDone
                ? t("today.doneHint")
                : next?.session
                  ? t("today.restHint", {
                      title: next.session.title,
                      day: format.dateTime(localInstant(next.day, "12:00", timeZone), {
                        weekday: "long",
                        timeZone,
                      }),
                    })
                  : t("today.restNone")}
            </p>
          </div>
        </div>
      </ToneBlock>
    );
  }

  return (
    <ToneBlock tone="sport" icon={DumbbellIcon} title={t("today.label")} titleId="sport-today">
      <div className="flex flex-col gap-5 pt-3 pb-4">
        <div className="flex flex-wrap items-center gap-2 empty:hidden">
          {session.moment ? (
            <span className="rounded-full bg-fg/6 px-2.5 py-0.5 text-xs text-soft">
              {tMoments(session.moment)}
            </span>
          ) : null}
          {session.moved ? (
            <span className="rounded-full bg-module-sport/12 px-2.5 py-0.5 text-xs font-medium text-module-sport">
              {t("today.catchUp")}
            </span>
          ) : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <h3 className="font-display text-[1.875rem] leading-tight font-semibold tracking-tight">
            {session.title}
          </h3>
          {session.focus ? <p className="text-soft">{session.focus}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-fg/6 px-3 py-1 text-sm font-medium tabular-nums">
            {t("today.minutes", { count: session.durationMin })}
          </span>
          <span className="rounded-full bg-fg/6 px-3 py-1 text-sm font-medium">
            {t("today.exercises", { count: session.exercises.length })}
          </span>
        </div>
        {session.light ? (
          <p className="rounded-2xl bg-accent/10 px-4 py-3 text-sm text-soft">{t("today.light")}</p>
        ) : null}
        <ol className="flex flex-col gap-1.5 text-sm text-muted">
          {session.exercises.slice(0, 4).map((exercise) => (
            <li key={exercise.key} className="flex items-center gap-2.5">
              <span aria-hidden className="size-2 rotate-45 rounded-drop bg-module-sport" />
              {exercise.name}
            </li>
          ))}
        </ol>
        {/* Démarrer : même pilule que les actions principales, avec un « play » en goutte. */}
        <Link
          href="/sport/session"
          className="group flex h-16 items-center gap-3 self-stretch rounded-full bg-accent pr-6 pl-2.5 text-on-accent inset-shadow-button transition-[scale,background-color] duration-200 outline-none hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98] motion-reduce:transition-none sm:min-w-72 sm:self-start"
        >
          <span aria-hidden className="relative grid size-11 shrink-0 place-items-center">
            <span className="absolute inset-0 animate-blob rounded-blob bg-on-accent/18 [animation-delay:-3s] motion-reduce:animate-none" />
            <svg viewBox="0 0 24 24" className="relative ml-0.5 size-5 fill-current">
              <path d="M8 5.5v13l11-6.5z" />
            </svg>
          </span>
          <span className="flex-1 font-display text-lg font-semibold tracking-tight">
            {t("today.start")}
          </span>
          <ArrowRightIcon className="size-5 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" />
        </Link>
      </div>
    </ToneBlock>
  );
}

async function WeekStrip({ overview, today }: { overview: SportOverview; today: string }) {
  const [t, locale] = await Promise.all([getTranslations("sport.week"), getLocale()]);
  return (
    <ToneBlock
      tone="sport"
      icon={RepeatIcon}
      title={t("title")}
      titleId="sport-week"
      aside={
        <span className="rounded-full bg-module-sport/12 px-2.5 py-0.5 text-xs font-semibold text-module-sport tabular-nums">
          {t("count", { done: overview.week.done, planned: overview.week.planned })}
        </span>
      }
    >
      <ol aria-label={t("label")} className="grid grid-cols-7 gap-1 pt-3 pb-3">
        {overview.week.days.map((day, index) => (
          <li key={day.day} className="flex flex-col items-center gap-2" title={day.session?.title}>
            <span
              className={cn(
                "text-[0.6875rem] font-semibold uppercase",
                day.day === today ? "text-module-sport" : "text-muted",
              )}
            >
              {weekdayShort(index + 1, locale).slice(0, 1)}
            </span>
            <span className="grid size-4 place-items-center">
              <span
                aria-hidden
                className={cn("block size-3.5 rotate-45 rounded-drop", DROP[day.status])}
              />
            </span>
            <span className="sr-only">{t(`status.${day.status}`)}</span>
          </li>
        ))}
      </ol>
    </ToneBlock>
  );
}

async function Progress({ overview }: { overview: SportOverview }) {
  const [t, format] = await Promise.all([getTranslations("sport.progress"), getFormatter()]);
  const has = overview.records.length > 0 || overview.progress.length > 0;
  return (
    <ToneBlock tone="sport" icon={StarIcon} title={t("title")} titleId="sport-progress">
      <div className="flex flex-col gap-4 pt-3 pb-4">
        {!has ? <p className="text-sm text-muted">{t("empty")}</p> : null}
        {overview.records.length > 0 ? (
          <ul aria-label={t("records")} className="flex flex-wrap gap-2">
            {overview.records.map((record) => (
              <li
                key={`${record.exerciseKey}-${record.date}`}
                className="flex animate-pop items-center gap-2 rounded-full border border-module-sport/30 bg-module-sport/10 px-3.5 py-1.5 text-sm motion-reduce:animate-none"
              >
                <span aria-hidden className="size-2.5 rotate-45 rounded-drop bg-module-sport" />
                <span className="font-semibold">{record.exerciseName}</span>
                <span className="text-soft tabular-nums">
                  {t(
                    `unit.${record.kind === "weight" ? "kg" : record.kind === "duration" ? "s" : "reps"}`,
                    {
                      value: record.value,
                    },
                  )}
                </span>
                <span className="text-xs text-muted">
                  {format.dateTime(new Date(`${record.date}T12:00:00`), {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {overview.progress.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {overview.progress.map((series) => (
              <ProgressChart
                key={series.key}
                title={series.unit === "km" ? t("distance") : series.name}
                points={series.points}
                format={series.unit}
              />
            ))}
          </div>
        ) : null}
      </div>
    </ToneBlock>
  );
}
