import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { BriefCard } from "@/components/daily/brief-card";
import { HomeSkeleton } from "@/components/layout/page-skeletons";
import { ReviewCard } from "@/components/review/review-card";
import { CheckinCta } from "@/components/daily/checkin-cta";
import { DayProgram } from "@/components/daily/day-program";
import { ModuleCard } from "@/components/home/module-card";
import { HomeProgress, HomeProgressSkeleton } from "@/components/progress/home-progress";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { SECTION_ACTION } from "@/components/ui/section-header";

import { lookupMessage } from "@/i18n/lookup";
import { auth } from "@/lib/auth";
import { getCheckinData } from "@/lib/daily/checkin.server";
import { getUserClock } from "@/lib/daily/clock";
import { isAfterLocalTime } from "@/lib/daily/day";
import { getDayTasks, getOverdueTasks } from "@/lib/daily/tasks.server";
import { prisma } from "@/lib/prisma";
import { isModuleKey } from "@/modules/keys";
import { MODULES } from "@/modules/registry";
import { MODULE_SERVER } from "@/modules/registry.server";
import { getHabitViews } from "@/modules/routines/service";
import { getWeek } from "@/modules/sport/service";
import en from "../../../messages/en.json";
import fr from "../../../messages/fr.json";

const enabledHas = (modules: { key: string }[], key: string) =>
  modules.some((module) => module.key === key);

/**
 * Accueil : le brief, ce qu'il y a à faire aujourd'hui (ou le check-in le soir, en tête),
 * les modules, puis un rappel de progression.
 */
export default function HomePage({ searchParams }: PageProps<"/">) {
  // Le squelette s'affiche dès le tap (coquille préchargée) ; le contenu arrive en flux.
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Lecture en base à chaque requête : rien à pré-rendre (Cache Components).
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const clock = await getUserClock(userId);
  const [t, tModules, localeRaw, modules, tasks, overdue, checkin, params] = await Promise.all([
    getTranslations("daily"),
    getTranslations("homeModules"),
    getLocale(),
    prisma.userModule.findMany({
      where: { userId, enabled: true },
      select: { key: true },
      orderBy: [{ position: "asc" }, { key: "asc" }],
    }),
    getDayTasks(userId, clock.today, clock.timeZone),
    getOverdueTasks(userId, clock.today, clock.timeZone, 3),
    getCheckinData(clock),
    searchParams,
  ]);
  const locale = localeRaw === "en" ? "en" : "fr";
  const messages = locale === "en" ? en : fr;
  // Habitudes prévues aujourd'hui (module Routines actif), affichées avec les tâches.
  // Habitudes et séance du jour : lues en parallèle.
  const [habitViews, sportData] = await Promise.all([
    enabledHas(modules, "ROUTINES")
      ? getHabitViews(userId, clock.today, clock.timeZone, { calendarDays: 1 })
      : null,
    enabledHas(modules, "SPORT") ? getWeek(userId, clock.today) : null,
  ]);
  const habits = habitViews
    ? habitViews
        .filter((habit) => habit.dueToday)
        .map((habit) => ({
          id: habit.id,
          name: habit.name,
          moment: habit.moment,
          done: habit.doneToday,
        }))
    : [];
  // Séance de sport du jour (module Sport actif, programme en place).
  const sportWeek = sportData?.week ?? null;
  const todayEntry = sportWeek?.days.find((day) => day.day === clock.today);
  const workout =
    todayEntry?.session && (todayEntry.status === "today" || todayEntry.status === "done")
      ? {
          title: todayEntry.session.title,
          moment: todayEntry.session.moment,
          durationMin: todayEntry.session.durationMin,
          done: todayEntry.status === "done",
        }
      : null;
  // Ordre choisi sur la page Modules (glisser-déposer).
  const enabled = modules.map((m) => m.key).filter(isModuleKey);
  // Après l'heure du check-in (ou depuis la notification), tant qu'il n'est pas fait.
  const askCheckin = params.checkin === "1";
  const showCheckin =
    !checkin.done &&
    (askCheckin || isAfterLocalTime(new Date(), clock.timeZone, clock.checkinTime));

  return (
    <div className="flex flex-col">
      <PageBackdrop />

      <div className="flex flex-col gap-12">
        {/* Le soir, une seule chose à faire : le check-in passe en tête. */}
        {showCheckin ? (
          <section
            aria-label={t("brief.today")}
            className="rounded-4xl bg-surface p-6 inset-shadow-glass"
          >
            <CheckinCta steps={checkin.steps} autoOpen={askCheckin} />
          </section>
        ) : null}

        {/* Dimanche soir → lundi soir : la revue de la semaine, tant qu'elle n'est pas faite. */}
        <Suspense fallback={null}>
          <ReviewCard userId={userId} />
        </Suspense>

        <BriefCard clock={clock} />

        {/* Le cœur de la page : ce qu'il y a à faire aujourd'hui. */}
        {showCheckin ? null : (
          <section aria-label={t("brief.today")}>
            <DayProgram tasks={tasks} overdue={overdue} habits={habits} workout={workout} />
          </section>
        )}

        <section aria-labelledby="home-modules" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h2 id="home-modules" className="font-display text-lg font-semibold tracking-tight">
              {tModules("title")}
            </h2>
            <Link href="/modules" className={SECTION_ACTION}>
              {tModules("manage")}
            </Link>
          </div>
          {enabled.length === 0 ? (
            <p className="text-sm text-muted">{tModules("none")}</p>
          ) : (
            // Rangée horizontale : la carte suivante dépasse à droite, barre de défilement masquée.
            <div className="-mx-5 flex snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto px-5 pb-1 md:-mx-8 md:scroll-px-8 md:px-8 [&::-webkit-scrollbar]:hidden">
              {enabled.map((key) => {
                const HomeCard = MODULE_SERVER[key]?.HomeCard;
                if (HomeCard) return <HomeCard key={key} userId={userId} locale={locale} />;
                return (
                  <ModuleCard
                    key={key}
                    tone={MODULES[key].tone}
                    icon={MODULES[key].icon}
                    label={lookupMessage(messages, `registry.${key}.name`) ?? key}
                    title={tModules("soon")}
                    detail={tModules("soonDetail")}
                    muted
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* La progression en rappel : le détail est dans son onglet. */}
        <Suspense fallback={<HomeProgressSkeleton />}>
          <HomeProgress userId={userId} />
        </Suspense>
      </div>
    </div>
  );
}
