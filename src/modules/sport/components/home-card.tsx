import { getTranslations } from "next-intl/server";

import { ModuleCard } from "@/components/home/module-card";
import { getUserClock } from "@/lib/daily/clock";
import { MODULES } from "@/modules/registry";

import { getWeek } from "../service";

/** Carte d'accueil du Sport : séance du jour, jauge liquide des séances de la semaine. */
export async function SportHomeCard({
  userId,
  size = "md",
}: {
  userId: string;
  locale: "fr" | "en";
  size?: "md" | "lg";
}) {
  const [t, clock] = await Promise.all([getTranslations("sport"), getUserClock(userId)]);
  const { plan, week } = await getWeek(userId, clock.today);
  const base = {
    href: MODULES.SPORT.routes?.main ?? "/sport",
    tone: MODULES.SPORT.tone,
    icon: MODULES.SPORT.icon,
    label: t("card.label"),
    size,
  } as const;
  if (!plan)
    return <ModuleCard {...base} title={t("card.noPlan")} detail={t("card.noPlanDetail")} muted />;
  const today = week.today?.session;
  const todayDone = week.days.find((d) => d.day === clock.today)?.status === "done";
  return (
    <ModuleCard
      {...base}
      title={today ? today.title : todayDone ? t("card.done") : t("card.rest")}
      detail={today ? t("card.minutes", { count: today.durationMin }) : undefined}
      figure={`${week.done}/${week.planned}`}
      fill={week.planned > 0 ? Math.round((week.done / week.planned) * 100) : 0}
    />
  );
}
