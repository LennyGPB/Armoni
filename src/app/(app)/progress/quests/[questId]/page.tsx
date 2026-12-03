import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";

import { questGoal, questTitle } from "@/components/progress/quest-text";
import { CheckIcon } from "@/components/ui/icons";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { auth } from "@/lib/auth";
import { localInstant, shiftDay } from "@/lib/daily/day";
import { getQuestDetail, syncProgress } from "@/lib/progress/service";
import { cn } from "@/lib/utils";
import { BackBlob } from "@/modules/budget/components/back-link";

/** Détail d'une quête : objectif, jauge, récompense, et ce qui compte déjà (mesuré sur les données). */
export default async function QuestPage({ params }: PageProps<"/progress/quests/[questId]">) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const { questId } = await params;

  const [t, format, quest, sync] = await Promise.all([
    getTranslations("progress"),
    getFormatter(),
    getQuestDetail(userId, questId),
    syncProgress(userId),
  ]);
  if (!quest) notFound();
  const { timeZone } = sync.clock;
  const date = (day: string, withWeekday = false) =>
    format.dateTime(localInstant(day, "12:00", timeZone), {
      ...(withWeekday ? { weekday: "long" } : {}),
      day: "numeric",
      month: "long",
      timeZone,
    });
  const { state } = quest;

  return (
    <div className="flex flex-col gap-10">
      <PageBackdrop />
      <div className="flex items-center gap-3">
        <BackBlob href="/progress" label={t("back")} />
        <p className="text-sm text-muted">
          {t("quests.detail.week", {
            from: date(quest.weekStart),
            to: date(shiftDay(quest.weekStart, 6)),
          })}
        </p>
      </div>

      <header className="flex flex-col items-center gap-5 text-center">
        <LiquidProgress
          shape="circle"
          size="lg"
          value={state.value}
          max={state.target}
          label={questTitle(t, quest)}
          valueText={`${state.value}/${state.target}`}
        />
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-balance">
            {questTitle(t, quest)}
          </h1>
          <p className="text-soft">{questGoal(t, quest)}</p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold tabular-nums",
            state.done ? "bg-accent text-on-accent" : "bg-accent/12 text-accent",
          )}
        >
          {state.done ? <CheckIcon className="size-4" /> : null}
          {state.done
            ? `${t("quests.done")} · ${t("quests.reward", { xp: quest.xp })}`
            : state.failed
              ? t("quests.failed")
              : `${t("quests.detail.rewardLabel")} · ${t("quests.reward", { xp: quest.xp })}`}
        </span>
      </header>

      <section className="flex flex-col gap-2 rounded-4xl bg-surface/70 p-6 inset-shadow-glass">
        <p className="text-sm text-soft">{t(`quests.howItCounts.${quest.metric}`)}</p>
        <p className="text-xs text-muted">{t("quests.detail.realistic")}</p>
      </section>

      {quest.metric !== "NO_SPEND_WEEKEND" ? (
        <section aria-labelledby="counted" className="flex flex-col gap-3">
          <h2 id="counted" className="font-display text-xl font-semibold tracking-tight">
            {t("quests.detail.counted")}
          </h2>
          {quest.counted.length === 0 ? (
            <p className="text-sm text-muted">{t("quests.detail.nothingYet")}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-4xl bg-surface/70 px-5 inset-shadow-glass">
              {quest.counted.map((item, index) => (
                <li key={`${item.day}-${index}`} className="flex items-center gap-3 py-3">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rotate-45 rounded-drop bg-accent"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {item.label ??
                      (item.source ? t(`history.sources.${item.source}`) : date(item.day, true))}
                  </span>
                  <span className="shrink-0 text-xs text-muted first-letter:uppercase">
                    {date(item.day, true)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
