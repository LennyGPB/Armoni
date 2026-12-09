import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { ModuleIcon3D } from "@/components/home/module-icon-3d";
import { BoltIcon } from "@/components/ui/icons";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import { levelInfo, tierFor } from "@/lib/progress/level";
import { ensureTitles, ensureWeekQuests, syncProgress, titleFor } from "@/lib/progress/service";
import { cn } from "@/lib/utils";

import { levelTitle, questGoal, questTitle } from "./quest-text";

/** Même famille que les blocs « Aujourd'hui » : pas de fond, bordure accent, bulle 3D. */
const CARD = "flex flex-col gap-4 rounded-4xl border border-fg/12 px-5 pt-4 pb-5";

/**
 * Bloc progression de l'accueil : niveau, titre, XP restante, série et la quête la plus
 * avancée. Mène à /progress.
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
  // La quête la plus proche du but (pas encore réussie), sinon la première.
  const quest =
    [...quests]
      .filter((q) => !q.state.done && !q.state.failed)
      .sort((a, b) => b.state.value / b.state.target - a.state.value / a.state.target)[0] ?? null;
  const allDone = quests.length > 0 && quests.every((q) => q.state.done);

  return (
    <Link
      href="/progress"
      aria-label={t("home.open")}
      className={cn(
        CARD,
        "transition-[scale] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99] motion-reduce:transition-none",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2.5 text-sm font-semibold text-accent">
          <ModuleIcon3D tone="entity" icon={BoltIcon} className="-my-1 size-9 shrink-0" />
          {t("title")}
        </p>
        {/* La série, discrète, en face du titre. */}
        <span className="text-xs font-medium text-muted">
          {t("streak.days", { count: sync.streak.current })}
        </span>
      </div>

      <div className="flex items-center gap-4">
        <LiquidProgress
          shape="circle"
          size="sm"
          value={Math.round(info.ratio * 100)}
          label={t("gaugeLabel", { level: info.level + 1 })}
          valueText={String(info.level)}
          className="text-lg"
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="truncate font-display text-lg font-semibold tracking-tight">{title}</h2>
          <p className="text-sm text-soft tabular-nums">
            {info.max ? t("maxLevel") : t("xpLeft", { xp: info.left, level: info.level + 1 })}
          </p>
        </div>
      </div>

      {quest ? (
        <div className="flex flex-col gap-2.5 border-t border-fg/8 pt-4">
          {/* L'objectif concret, la récompense en face, puis la jauge. */}
          <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate text-sm font-medium">{questGoal(t, quest)}</p>
            <span className="shrink-0 text-xs font-semibold text-accent tabular-nums">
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
        </div>
      ) : allDone ? (
        <p className="border-t border-fg/8 pt-4 text-sm text-soft">{t("quests.allDone")}</p>
      ) : null}
    </Link>
  );
}

/** Pendant le calcul (première quête de la semaine : génération) : même gabarit, sans contenu. */
export function HomeProgressSkeleton() {
  return (
    <div aria-hidden className={CARD}>
      <div className="flex items-center gap-2.5">
        <span className="size-9 animate-pulse rounded-blob bg-accent/15" />
        <span className="h-4 w-24 animate-pulse rounded-full bg-fg/6" />
      </div>
      <div className="flex items-center gap-4">
        <span className="size-16 animate-pulse rounded-full bg-fg/6" />
        <div className="flex flex-1 flex-col gap-2">
          <span className="h-5 w-2/5 animate-pulse rounded-full bg-fg/6" />
          <span className="h-4 w-3/5 animate-pulse rounded-full bg-fg/6" />
        </div>
      </div>
      <span className="h-12 animate-pulse rounded-2xl bg-fg/6" />
    </div>
  );
}
