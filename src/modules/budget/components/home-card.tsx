import { getLocale, getTranslations } from "next-intl/server";

import { ModuleCard } from "@/components/home/module-card";
import { getUserClock } from "@/lib/daily/clock";
import { prisma } from "@/lib/prisma";
import { MODULES } from "@/modules/registry";

import { formatMoney } from "../money";
import { savingsProgress } from "../savings";
import { getWeekEnvelope } from "../service";

/** Carte d'accueil du Budget : dépensé de la semaine sur l'enveloppe (jauge), objectif principal. */
export async function BudgetHomeCard({
  userId,
  size = "md",
}: {
  userId: string;
  locale: "fr" | "en";
  size?: "md" | "lg";
}) {
  const [t, locale, clock] = await Promise.all([
    getTranslations("budget"),
    getLocale(),
    getUserClock(userId),
  ]);
  const [week, goal] = await Promise.all([
    getWeekEnvelope(userId, clock.today),
    prisma.savingsGoal.findFirst({
      where: { userId, archived: false, targetMinor: { gt: 0 } },
      orderBy: { createdAt: "asc" },
      select: {
        name: true,
        targetMinor: true,
        deadline: true,
        deposits: { select: { amountMinor: true } },
      },
    }),
  ]);
  const progress = goal
    ? savingsProgress(
        goal.deposits.reduce((s, d) => s + d.amountMinor, 0),
        goal.targetMinor,
        null,
        clock.today,
      )
    : null;
  const money = (minor: number) => formatMoney(minor, week.mainCurrency, locale);
  return (
    <ModuleCard
      href={MODULES.BUDGET.routes?.main ?? "/budget"}
      tone={MODULES.BUDGET.tone}
      icon={MODULES.BUDGET.icon}
      label={t("card.label")}
      size={size}
      title={
        week.envelope
          ? t("card.spentOf", { spent: money(week.spent), envelope: money(week.envelope.amount) })
          : t("card.spent", { spent: money(week.spent) })
      }
      detail={
        goal && progress
          ? t("card.goal", { name: goal.name, percent: Math.round(progress.ratio * 100) })
          : t("card.week")
      }
      figure={week.envelope ? `${Math.round(week.envelope.ratio * 100)} %` : undefined}
      fill={week.envelope ? Math.min(100, Math.round(week.envelope.ratio * 100)) : 0}
    />
  );
}
