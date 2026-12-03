import { getTranslations } from "next-intl/server";

import { ModuleCard } from "@/components/home/module-card";
import { getUserClock } from "@/lib/daily/clock";
import { MODULES } from "@/modules/registry";

import { getHabitViews } from "../service";

/** Carte d'accueil des Routines : habitudes du jour (jauge liquide X sur Y) et plus longue série. */
export async function RoutinesHomeCard({
  userId,
  size = "md",
}: {
  userId: string;
  locale: "fr" | "en";
  size?: "md" | "lg";
}) {
  const [t, clock] = await Promise.all([getTranslations("routines"), getUserClock(userId)]);
  const habits = (
    await getHabitViews(userId, clock.today, clock.timeZone, { calendarDays: 1 })
  ).filter((habit) => habit.status === "ACTIVE");
  const base = {
    href: MODULES.ROUTINES.routes?.main ?? "/routines",
    tone: MODULES.ROUTINES.tone,
    icon: MODULES.ROUTINES.icon,
    label: t("card.label"),
    size,
  } as const;

  if (habits.length === 0)
    return (
      <ModuleCard {...base} title={t("card.emptyTitle")} detail={t("card.emptyDetail")} muted />
    );

  const due = habits.filter((habit) => habit.dueToday);
  const done = due.filter((habit) => habit.doneToday).length;
  const best = [...habits].sort((a, b) => b.streak.current - a.streak.current)[0];
  return (
    <ModuleCard
      {...base}
      title={
        due.length === 0
          ? t("card.restDay")
          : done === due.length
            ? t("card.allDone")
            : t("card.todo", { count: due.length - done })
      }
      detail={
        best.streak.current > 0
          ? t(best.streak.unit === "weeks" ? "card.bestWeeks" : "card.bestDays", {
              count: best.streak.current,
              name: best.name,
            })
          : undefined
      }
      figure={due.length > 0 ? `${done}/${due.length}` : undefined}
      fill={due.length > 0 ? Math.round((done / due.length) * 100) : 0}
    />
  );
}
