import { getTranslations } from "next-intl/server";

import { PageBackdrop } from "@/components/ui/page-backdrop";
import { ListIcon } from "@/components/ui/icons";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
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
 * la suggestion d'allègement éventuelle, « Mes habitudes » (liste simple),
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
          {/* « Aujourd'hui », l'allègement éventuel et toutes les habitudes : reliés. */}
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
              {/* Toutes les habitudes, en liste : le détail est sur chaque fiche. */}
              <ToneBlock
                tone="routine"
                icon={ListIcon}
                title={t("mine")}
                titleId="routines-mine"
                aside={<span className="text-sm text-muted tabular-nums">{habits.length}</span>}
                className="pb-3"
              >
                <ul className="flex flex-col pt-2">
                  {habits.map((habit) => (
                    <li key={habit.id}>
                      <HabitCard habit={habit} />
                    </li>
                  ))}
                </ul>
              </ToneBlock>
            </LinkedBlocks>
          </div>
        </>
      )}

      <NewHabitButton aspirations={aspirations} />
    </div>
  );
}
