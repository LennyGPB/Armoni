import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { ArrowRightIcon } from "@/components/ui/icons";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import { levelInfo, tierFor } from "@/lib/progress/level";
import { ensureTitles, ensureWeekQuests, syncProgress, titleFor } from "@/lib/progress/service";
import { cn } from "@/lib/utils";

import { levelTitle, questGoal, questTitle } from "./quest-text";

/** Version courte : une seule rangée, la page Progression a le détail. */
const CARD = "flex items-center gap-4 rounded-4xl border border-fg/12 py-3.5 pr-5 pl-3.5";

/**
 * Rappel de progression sur l'accueil : le niveau dans un rond liquide, le titre et
 * la quête la plus avancée en une jauge. Mène à /progress.
 */
export async function HomeProgress({ userId }: { userId: string }) {
  const [t, sync, quests, titles] = await Promise.all([
    getTranslations("progress"),
    syncProgress(userId),
    ensureWeekQuests(userId),
    ensureTitles(userId),
  ]);
  const info = levelInfo(sync.xp, sync.level);
  const title = levelTitle(t, titleFor(titles, info.level), tierFor(info.level));
  // La quête la plus proche du but (pas encore réussie).
  const quest =
    [...quests]
      .filter((q) => !q.state.done && !q.state.failed)
      .sort((a, b) => b.state.value / b.state.target - a.state.value / a.state.target)[0] ?? null;

  return (
    <Link
      href="/progress"
      aria-label={t("home.open")}
      className={cn(
        CARD,
        "transition-[scale,border-color] duration-200 outline-none hover:border-fg/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99] motion-reduce:transition-none",
      )}
    >
      <LiquidProgress
        shape="circle"
        size="sm"
        value={Math.round(info.ratio * 100)}
        label={t("gaugeLabel", { level: info.level + 1 })}
        valueText={String(info.level)}
        className="size-14 font-display text-xl font-semibold"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h2 className="truncate font-display text-base font-semibold tracking-tight">{title}</h2>
        {quest ? (
          <>
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <span className="min-w-0 truncate text-soft">{questGoal(t, quest)}</span>
              <span className="shrink-0 font-semibold text-accent tabular-nums">
                {t("quests.reward", { xp: quest.xp })}
              </span>
            </div>
            <LiquidProgress
              value={quest.state.value}
              max={quest.state.target}
              size="sm"
              label={questTitle(t, quest)}
              valueText={t("quests.progress", {
                value: quest.state.value,
                target: quest.state.target,
              })}
            />
          </>
        ) : (
          <p className="text-xs text-soft tabular-nums">
            {info.max ? t("maxLevel") : t("xpLeft", { xp: info.left, level: info.level + 1 })}
          </p>
        )}
      </div>
      <ArrowRightIcon aria-hidden className="size-4 shrink-0 text-muted" />
    </Link>
  );
}

/** Pendant le calcul (première quête de la semaine : génération) : même gabarit, sans contenu. */
export function HomeProgressSkeleton() {
  return (
    <div aria-hidden className={CARD}>
      <span className="size-14 shrink-0 animate-pulse rounded-full bg-fg/6" />
      <div className="flex flex-1 flex-col gap-2">
        <span className="h-4 w-2/5 animate-pulse rounded-full bg-fg/6" />
        <span className="h-3 w-3/5 animate-pulse rounded-full bg-fg/6" />
        <span className="h-2 w-full animate-pulse rounded-full bg-fg/6" />
      </div>
    </div>
  );
}
