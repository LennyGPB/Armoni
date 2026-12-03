import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { ArrowLeftIcon } from "@/components/ui/icons";
import { StatTile } from "@/components/ui/info-group";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { auth } from "@/lib/auth";
import { getUserClock } from "@/lib/daily/clock";
import { dbDateToDay } from "@/lib/daily/day";
import { prisma } from "@/lib/prisma";
import { CheckHistory, HabitActions } from "@/modules/routines/components/habit-actions";
import { HabitCalendar } from "@/modules/routines/components/habit-calendar";
import { describeFrequency } from "@/modules/routines/format";
import { getHabitViews } from "@/modules/routines/service";

/** Fiche d'une habitude : calendrier sur 3 mois, meilleure série, régularité, historique. */
export default async function HabitPage({ params }: { params: Promise<{ habitId: string }> }) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const { habitId } = await params;

  const clock = await getUserClock(userId);
  const [t, locale, views, checks, profile] = await Promise.all([
    getTranslations("routines"),
    getLocale(),
    getHabitViews(userId, clock.today, clock.timeZone, {
      habitId,
      calendarDays: 91,
      includeArchived: true,
    }),
    prisma.habitCheck.findMany({
      where: { userId, habitId },
      orderBy: { date: "desc" },
      take: 30,
      select: { date: true, source: true },
    }),
    prisma.userProfile.findUnique({ where: { userId }, select: { aspirations: true } }),
  ]);
  const habit = views[0];
  if (!habit) notFound();

  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/routines"
          aria-label={t("detail.back")}
          className="group relative grid size-11 place-items-center rounded-full text-on-accent transition-[scale] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-90 motion-reduce:transition-none"
        >
          <span
            aria-hidden
            className="absolute inset-0 animate-blob rounded-blob bg-accent inset-shadow-button transition-transform duration-300 group-hover:scale-110 motion-reduce:animate-none motion-reduce:transition-none"
          />
          <ArrowLeftIcon className="relative size-5" />
        </Link>
        {habit.status !== "ACTIVE" ? (
          <span className="rounded-full bg-fg/6 px-3 py-1 text-sm text-muted">
            {habit.status === "PAUSED" ? t("paused") : t("detail.archived")}
          </span>
        ) : null}
      </div>

      <header className="flex flex-col gap-2">
        <h1 className="font-display text-[2rem] leading-[1.05] font-semibold tracking-tight text-balance">
          {habit.name}
        </h1>
        <p className="text-soft">
          {[
            describeFrequency(habit, (key, values) => t(key, values), locale),
            habit.moment ? t(`moments.${habit.moment}`) : null,
            habit.targetMinutes ? t("minutes", { count: habit.targetMinutes }) : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p className="font-display text-lg font-semibold text-module-routine">
          {t(habit.streak.unit === "weeks" ? "streakWeeks" : "streakDays", {
            count: habit.streak.current,
          })}
        </p>
        {habit.aspiration ? (
          <span className="self-start rounded-full bg-module-routine/12 px-3 py-1 text-sm font-medium text-module-routine">
            {t("detail.linkedTo", { aspiration: habit.aspiration })}
          </span>
        ) : null}
      </header>

      <div className="grid grid-cols-3 gap-3">
        <StatTile value={habit.streak.best} label={t("detail.best")} />
        <StatTile
          value={`${Math.round(habit.regularity * 100)} %`}
          label={t("detail.regularity")}
        />
        <StatTile value={habit.streak.jokersLeft} label={t("detail.jokers")} />
      </div>

      <section
        aria-labelledby="habit-calendar"
        className="flex flex-col gap-4 rounded-4xl bg-surface p-5 inset-shadow-glass"
      >
        <h2 id="habit-calendar" className="font-display text-lg font-semibold tracking-tight">
          {t("detail.calendar")}
        </h2>
        <div className="[scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden">
          <HabitCalendar days={habit.calendar} label={t("detail.calendar")} size="md" />
        </div>
        <ul className="flex flex-wrap gap-4 text-xs text-muted">
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rotate-45 rounded-drop bg-module-routine" />
            {t("legend.done")}
          </li>
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-2.5 rotate-45 rounded-drop border-2 border-module-routine"
            />
            {t("legend.joker")}
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rotate-45 rounded-drop bg-fg/10" />
            {t("legend.missed")}
          </li>
        </ul>
      </section>

      <HabitActions
        habitId={habit.id}
        status={habit.status}
        aspirations={profile?.aspirations ?? []}
        initial={{
          name: habit.name,
          frequency: habit.frequency,
          timesPerWeek: habit.timesPerWeek,
          weekdays: habit.weekdays,
          moment: habit.moment,
          targetMinutes: habit.targetMinutes,
          aspiration: habit.aspiration,
        }}
      />

      <section aria-labelledby="habit-history" className="flex flex-col gap-4">
        <h2 id="habit-history" className="font-display text-xl font-semibold tracking-tight">
          {t("detail.history")}
        </h2>
        <CheckHistory
          habitId={habit.id}
          checks={checks.map((check) => ({ day: dbDateToDay(check.date), source: check.source }))}
        />
      </section>
    </div>
  );
}
