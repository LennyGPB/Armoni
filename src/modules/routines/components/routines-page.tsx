import { getTranslations } from "next-intl/server";

import { OutlineNeckX } from "@/components/daily/liquid-neck";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { LinkedBlocks } from "@/components/ui/tone-block";
import { getUserClock } from "@/lib/daily/clock";
import { prisma } from "@/lib/prisma";

import { getHabitViews } from "../service";
import { AdjustCard } from "./adjust-card";
import { HabitCard } from "./habit-card";
import { HabitIdeas } from "./habit-ideas";
import { NewHabitButton } from "./habit-sheet";
import { TodayHabits } from "./today-habits";

/**
 * Page Routines (/routines) : « Aujourd'hui » (jauge liquide, habitudes par moment),
 * la suggestion d'allègement éventuelle, « Mes habitudes » (cartes avec calendrier en gouttes),
 * et « Nouvelle habitude ». Sans habitude : 3 propositions de l'IA.
 */
export async function RoutinesPage({ userId }: { userId: string }) {
  const clock = await getUserClock(userId);
  const [t, habits, profile] = await Promise.all([
    getTranslations("routines"),
    getHabitViews(userId, clock.today, clock.timeZone),
    prisma.userProfile.findUnique({ where: { userId }, select: { aspirations: true } }),
  ]);
  const aspirations = profile?.aspirations ?? [];
  const today = habits.filter((habit) => habit.dueToday);
  const adjust = habits.find((habit) => habit.adjustment);

  return (
    // Marge basse : le bouton « Nouvelle habitude » flotte au-dessus du contenu.
    <div className="flex flex-col gap-8 pb-20">
      <PageBackdrop />
      <h1 className="sr-only">{t("title")}</h1>

      {habits.length === 0 ? (
        <HabitIdeas />
      ) : (
        <>
          {/* « Aujourd'hui » et l'allègement éventuel : reliés par un col liquide. */}
          <div className="flex flex-col">
            <LinkedBlocks>
              <TodayHabits
                habits={today.map((habit) => ({
                  id: habit.id,
                  name: habit.name,
                  moment: habit.moment,
                  targetMinutes: habit.targetMinutes,
                  doneToday: habit.doneToday,
                  streak: { current: habit.streak.current, unit: habit.streak.unit },
                }))}
              />
              {adjust?.adjustment ? (
                <AdjustCard habitId={adjust.id} name={adjust.name} adjustment={adjust.adjustment} />
              ) : null}
            </LinkedBlocks>
          </div>

          <section aria-labelledby="routines-mine" className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <h2 id="routines-mine" className="font-display text-xl font-semibold tracking-tight">
                {t("mine")}
              </h2>
              <span className="rounded-full bg-module-routine/12 px-2.5 py-0.5 text-xs font-semibold text-module-routine tabular-nums">
                {habits.length}
              </span>
            </div>
            {/* Rangée horizontale (la carte suivante dépasse à droite) : les cartes, à bordure seule,
                sont reliées par un col au trait. */}
            <ul
              aria-label={t("mine")}
              className="-mx-5 flex snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] items-center overflow-x-auto px-5 pb-1 md:-mx-8 md:scroll-px-8 md:px-8 [&::-webkit-scrollbar]:hidden"
            >
              {habits.map((habit, index) => (
                <li key={habit.id} className="flex shrink-0 items-center">
                  {index > 0 ? <OutlineNeckX /> : null}
                  <div className="w-72 snap-start">
                    <HabitCard habit={habit} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <NewHabitButton aspirations={aspirations} />
    </div>
  );
}
